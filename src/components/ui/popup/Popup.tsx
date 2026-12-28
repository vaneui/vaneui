import { forwardRef, useRef, useState, useEffect, useCallback, useId } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { createPortal } from 'react-dom';
import type { PopupProps } from "./PopupProps";
import { useTheme } from '../../themeContext';
import { ThemedComponent } from '../../themedComponent';
import { defaultPopupTheme } from './defaultPopupTheme';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';
import { useTransition } from '../../utils/transition';
import { useStackingContext } from '../../utils/stackingContext';
import { useControllableState } from '../../utils/controllableState';
import { useMergedRef } from '../../utils/mergedRef';
import { useHydrated } from '../../utils/useHydrated';
import { usePortalContext, portalContextAttributes } from '../../utils/portalContext';
import { pushEscapeHandler, ignoreEscape } from '../../utils/escapeStack';
import { getFocusableElements, getTabStops, retainPopupTabOrder, useFocusTrap } from '../../utils/focusTrap';
import { registerOverlay, isInOverlayFamily, setOverlayOpener, recordOutsidePressDismissal } from '../../utils/overlayStack';
import { addAnchorName } from '../../utils/anchorName';
import { INERT_PROPS, SKELETON_PLACEHOLDER_PROPS } from '../../utils/inertProps';
import { fullWidth, measurePlacement, placeBeside, placeOnScreen, reachNow, shiftedByPageScroll, tieTo, widthAt, windowSize, type Box, type PopupPlacement, type Size } from './popupPlacement';
import { lookInFrame, stopLooking } from './lookInFrame';

/** What places an open popup, and where. The browser does, with CSS anchor positioning, while the popup has all its
 *  height. One that is too tall for the room beside its anchor, and so scrolls inside, is placed by the script until
 *  it closes, tied to its anchor: WebKit tries the position options of a popup again on every style change inside it
 *  (an item's hover or focus, the scroll fade), and under the first one, which has no end, the list lost its scroll
 *  position. A popup that the browser puts in the wrong place, and every one in a browser without anchor positioning,
 *  is given a place on the screen. */
interface Placed {
  by: 'nothing' | 'browser' | 'tie' | 'screen';
  style: React.CSSProperties;
  placement: PopupPlacement | null;
  /** The height the script left it. */
  room?: number;
  /** The width it may take, tied to its anchor: what the browser had for it when the script took over. */
  reach?: number;
  /** How much of that it was given where its anchor was then. */
  given?: number;
}
const UNPLACED: Placed = { by: 'nothing', style: {}, placement: null };

interface AnchorStyles {
  positionArea: string;
  justifySelf?: string;
  alignSelf?: string;
}

// top/bottom span the whole row so a popup wider than its anchor keeps its own width (a single center cell
// would shrink it to the anchor); -start/-end use `span-*` so the popup edge aligns with the anchor's edge.
// Inline alignment is left to the spec's default (toward the anchor), which also holds under RTL.
function getAnchorStyles(placement: PopupPlacement): AnchorStyles {
  const map: Record<PopupPlacement, AnchorStyles> = {
    'top':    { positionArea: 'top span-all' },
    'bottom': { positionArea: 'bottom span-all' },
    'left':   { positionArea: 'center left' },
    'right':  { positionArea: 'center right' },

    'top-start':    { positionArea: 'top span-right' },
    'top-end':      { positionArea: 'top span-left' },
    'bottom-start': { positionArea: 'bottom span-right' },
    'bottom-end':   { positionArea: 'bottom span-left' },
    'left-start':   { positionArea: 'left span-bottom' },
    'left-end':     { positionArea: 'left span-top',    alignSelf: 'end' },
    'right-start':  { positionArea: 'right span-bottom' },
    'right-end':    { positionArea: 'right span-top',   alignSelf: 'end' },
  };
  return map[placement];
}

// The arrow is a square turned 45deg and centred on the popup edge, so its tip reaches half its
// diagonal (size * 0.7071) past that edge. With an arrow, the offset is measured from the tip:
// the gap grows by that reach, or the tip would touch or overlap the anchor.
const ARROW_SIZE_FALLBACK = 7;
const arrowReachCss = `var(--popup-arrow-size, ${ARROW_SIZE_FALLBACK}px) * ${Math.SQRT1_2.toFixed(4)}`;

function getArrowReachPx(popup: HTMLElement): number {
  const size = parseFloat(getComputedStyle(popup).getPropertyValue('--popup-arrow-size'));
  return (Number.isFinite(size) ? size : ARROW_SIZE_FALLBACK) * Math.SQRT1_2;
}

function getOffsetStyle(placement: PopupPlacement, offset: number, arrow: boolean): React.CSSProperties {
  const gap = arrow ? `calc(${offset}px + ${arrowReachCss})` : offset;
  // the capped @position-try options take the gap off the room above or below the anchor
  if (placement.startsWith('top') || placement.startsWith('bottom')) {
    return { ['--popup-gap' as string]: typeof gap === 'number' ? `${gap}px` : gap, [placement.startsWith('top') ? 'marginBottom' : 'marginTop']: gap };
  }
  if (placement.startsWith('left')) {
    return { marginRight: gap };
  }
  if (placement.startsWith('right')) {
    return { marginLeft: gap };
  }
  return {};
}

/** Ends the transitions that run on the popup's box: its place is never animated, also where the app puts a
 *  transition on everything. Its colors, its opacity and the open and close animations run on. */
function endBoxTransitions(popup: HTMLElement) {
  popup.getAnimations?.().forEach((animation) => {
    const { transitionProperty } = animation as CSSTransition;
    if (/^(top|right|bottom|left|width|height|max-height|margin-\w+)$/.test(transitionProperty)) animation.finish();
  });
}

/** The box the popup has in the layout: the open animation draws it smaller around its centre, which
 *  its bounding box shows. */
function layoutBox(popup: HTMLElement): Box {
  endBoxTransitions(popup);
  const rect = popup.getBoundingClientRect();
  const style = getComputedStyle(popup);
  if (style.transform === 'none') return rect;
  // rounded up to the 64th of a pixel layouts use: a hair narrower than its words, a popup would wrap them
  const roundUp = (size: number) => Math.ceil(size * 64) / 64;
  const width = roundUp(parseFloat(style.width) || rect.width);
  const height = roundUp(parseFloat(style.height) || rect.height);
  const left = rect.left + (rect.width - width) / 2;
  const top = rect.top + (rect.height - height) / 2;
  return { top, left, width, height, right: left + width, bottom: top + height };
}

/** The px of a computed limit of a size (its height, if not said), or `none` when there is none. */
const pxOf = (limit: string, none = Infinity, axis: keyof Size = 'height') =>
  (limit.endsWith('%') ? (parseFloat(limit) / 100) * windowSize()[axis] : parseFloat(limit)) || none;

/** The width of an anchor within the popup's own min-width and max-width: what `matchWidth` makes it. */
function matchedWidth(popup: HTMLElement, anchorWidth: number): number {
  const { minWidth, maxWidth } = getComputedStyle(popup);
  return Math.max(pxOf(minWidth, 0, 'width'), Math.min(anchorWidth, pxOf(maxWidth, Infinity, 'width')));
}

/** The max-height a popup has of its own (`given`, the one in its `style`, or one from a class), which the one the
 *  script gave it hides. The popup keeps its height meanwhile: a list that is made taller stops scrolling. */
function readOwnLimit(popup: HTMLElement, given: React.CSSProperties['maxHeight']): string {
  const { height, maxHeight } = popup.style;
  popup.style.height = getComputedStyle(popup).height;
  popup.style.maxHeight = typeof given === 'number' ? `${given}px` : given ?? '';
  endBoxTransitions(popup);
  const own = getComputedStyle(popup).maxHeight;
  popup.style.maxHeight = maxHeight;
  popup.style.height = height;
  endBoxTransitions(popup);
  return own;
}

/** Whether a box is where another one was, but for less than a pixel. */
const isAt = (a: Box, b: Box) => (['top', 'right', 'bottom', 'left'] as const).every(side => Math.abs(a[side] - b[side]) < 1);

/** The margins that cut the window down to `box`. */
function marginsAround(box: Box): string {
  const { width, height } = windowSize();
  return [box.top, width - box.right, height - box.bottom, box.left].map(inset => `${-Math.floor(inset)}px`).join(' ');
}

/** Calls `onMove` when the layout moves `anchor` away from `box`, which no event tells of: less of it then shows in
 *  the window cut down to that box (`rootMargin`). Nothing runs while it stays there. */
function watchPlace(anchor: HTMLElement, box: Box, rootMargin: string, onMove: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const threshold = Array.from({ length: 101 }, (_, percent) => percent / 100);
  const observer = new IntersectionObserver((entries) => {
    if (!isAt(entries[entries.length - 1].boundingClientRect, box)) onMove();
  }, { root: document, rootMargin, threshold });
  observer.observe(anchor);
  return () => observer.disconnect();
}

// tests for span-* values (Chrome/Edge 129+), not just basic position-area (Chrome 125+)
let _supportsAnchorPositioning: boolean | null = null;
function supportsAnchorPositioning(): boolean {
  if (_supportsAnchorPositioning === null) {
    _supportsAnchorPositioning = typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('position-area', 'bottom span-right');
  }
  return _supportsAnchorPositioning;
}

// A centred top/bottom popup wider than its anchor overflows a viewport edge (CSS has no shift), so after the
// flip it falls back to edge-aligned areas, which keep it on screen beside the anchor.
// A popup taller than the room on both sides of its anchor then takes one of the capped options
// (@position-try rules in rules.css): as tall as the room on the roomier side, scrolling inside, until the
// script ties it to its anchor.
// Popups centred beside their anchor (left, right) have no other side to go to, so they get none.
//
// An edge-aligned popup (-start, -end) tries the other side, the other edge, then both: in a corner of
// the screen (a menu on the last row of a table) only both flips put it on screen beside its anchor.
// Chrome tries no more than five options (seen in 148 and 158), so the list stops there: the capped
// options for an edge-aligned popup each pick the roomier side by themselves (--vane-popup-cap-y above
// or below the anchor, --vane-popup-cap-x hanging down or standing up beside it), one per edge. Their
// area lies right of the anchor's start edge; a popup aligned to its end edge takes them flipped first.
function getTryFallbacks(placement: PopupPlacement): string {
  const [side, align] = placement.split('-');
  if (placement === 'top' || placement === 'bottom') {
    const cap = side === 'bottom' ? '--vane-popup-cap-below' : '--vane-popup-cap-above';
    const flips = placement === 'top' ? 'flip-block, top span-right, top span-left, bottom span-right, bottom span-left'
      : 'flip-block, bottom span-right, bottom span-left, top span-right, top span-left';
    return [flips, cap, `${cap} flip-block`].join(', ');
  }
  if (!align) return 'flip-block, flip-inline';
  const vertical = side === 'top' || side === 'bottom';
  const cap = vertical ? '--vane-popup-cap-y' : '--vane-popup-cap-x';
  const endSide = vertical ? align === 'end' : side === 'left';
  const caps = endSide ? [`${cap} flip-inline`, cap] : [cap, `${cap} flip-inline`];
  return ['flip-block, flip-inline, flip-block flip-inline', ...caps].join(', ');
}

// align-self / justify-self are applied as VaneUI props (see anchorSelfProps),
// not inline styles, so only the position-area + offset + width stay here.
function buildCssAnchorStyles(
  anchorName: string,
  placement: PopupPlacement,
  offset: number,
  matchWidth: boolean,
  arrow: boolean,
): React.CSSProperties {
  const anchor = getAnchorStyles(placement);
  return {
    positionAnchor: `--${anchorName}`,
    positionArea: anchor.positionArea,
    positionTryFallbacks: getTryFallbacks(placement),
    ...getOffsetStyle(placement, offset, arrow),
    ...(matchWidth ? { width: 'anchor-size(width)' } : undefined),
  } as React.CSSProperties;
}

/** A popup placed by script at `box`, tied to its anchor (by this name) or at that place on the screen: up to `given` px
 *  wide, and one that is `full` as wide as that. Its max-height is the smaller of its own limit and the room. */
function placeByScript(tiedTo: string | null, anchorBox: Box, { box, placement, name, room }: ReturnType<typeof placeBeside>, given: number, ownLimit: string, matchWidth: boolean, full: boolean): Placed {
  const style = {
    // its gap to the anchor is in the insets
    marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0,
    ...(tiedTo ? { positionAnchor: `--${tiedTo}`, positionArea: 'none', positionTryFallbacks: 'none', ...tieTo(anchorBox, box, placement, given) }
      : placeOnScreen(box, placement, given)),
    // (a limit without a number in it, `none`, is none)
    maxHeight: /\d/.test(ownLimit) ? `min(${ownLimit}, ${room}px)` : room,
    ...(matchWidth ? { width: tiedTo ? 'anchor-size(width)' : box.width } : full ? { width: given } : undefined),
  } as React.CSSProperties;
  // One on the screen that was asked for at an edge is named by the edge it was given, as in 1.19.0 without anchor
  // positioning. Its box does not always tell: as wide as its anchor, it is level with both edges.
  return { by: tiedTo ? 'tie' : 'screen', style, placement: !tiedTo && placement.includes('-') ? placement : name, room, given: tiedTo ? given : undefined };
}

// Map a placement's anchor-grid edge alignment to VaneUI alignSelf/justifySelf
// boolean props. Inert on the JS-fallback path (absolute top/left positioning),
// so they can be applied unconditionally.
// The width props a consumer can give a popup in `style`, and the max-width utilities in its
// `className` (a width utility replaces `w-fit` through the class merge already).
const OWN_WIDTH_STYLES = ['width', 'maxWidth', 'inlineSize', 'maxInlineSize'] as const;
const MAX_WIDTH_CLASS = /(?:^|\s)(?:\S+:)?!?max-w-/;

/** Whether a popup has a width of its own (`matchWidth`, or a width or max-width in `style` or
 *  `className`). The rule that grows a fit-width popup's scroll box to its content (rules.css) skips
 *  it, or the content would run past the width the popup was given. */
export function hasOwnPopupWidth(matchWidth: boolean, style: unknown, className: unknown): boolean {
  if (matchWidth) return true;
  if (style && typeof style === 'object') {
    const s = style as Record<string, unknown>;
    if (OWN_WIDTH_STYLES.some((key) => s[key] !== undefined && s[key] !== null && s[key] !== '')) return true;
  }
  return typeof className === 'string' && MAX_WIDTH_CLASS.test(className);
}

function anchorSelfProps(placement: PopupPlacement): Record<string, boolean> {
  const anchor = getAnchorStyles(placement);
  const justifyMap: Record<string, string> = {
    start: 'justifySelfStart', end: 'justifySelfEnd', center: 'justifySelfCenter', stretch: 'justifySelfStretch',
  };
  const alignMap: Record<string, string> = {
    start: 'alignSelfStart', end: 'alignSelfEnd', center: 'alignSelfCenter', stretch: 'alignSelfStretch',
  };
  const out: Record<string, boolean> = {};
  if (anchor.justifySelf && justifyMap[anchor.justifySelf]) out[justifyMap[anchor.justifySelf]] = true;
  if (anchor.alignSelf && alignMap[anchor.alignSelf]) out[alignMap[anchor.alignSelf]] = true;
  return out;
}

// Composite-widget popups (Menu etc.) own their own focusable items, so the scroll box must NOT be
// a tab stop (it would break the role's required children), and a tooltip is never focusable
// itself: it describes its trigger.
const COMPOSITE_ROLES = ['menu', 'menubar', 'listbox', 'tree', 'treegrid', 'grid', 'tablist', 'radiogroup'];

// Focus the first control of a popup's content; the scroll box is a tab stop only for scrolling.
// With nothing focusable (or content that is still a placeholder), the popup itself takes focus.
function focusPopupContent(popup: HTMLElement): void {
  const focusable = getFocusableElements(popup).filter(el => !el.classList.contains('vane-popup-scroll'));
  if (focusable.length > 0) {
    focusable[0].focus();
  } else {
    popup.setAttribute('tabindex', '-1');
    popup.focus();
  }
}

export const Popup = forwardRef<HTMLDivElement, PopupProps>(
  function Popup(
    {
      open: openProp,
      onClose: onCloseProp,
      defaultOpen = false,
      onOpenChange,
      anchorRef,
      offset = 4,
      closeOnEscape = true,
      closeOnClickOutside = true,
      portal = true,
      matchWidth = false,
      keepMounted = false,
      noAnimation = false,
      transitionDuration = 200,
      role = 'dialog',
      arrow = false,
      disabled = false,
      modal = false,
      autoFocus = false,
      onEnterComplete,
      onExitComplete,
      hideWhenDetached = false,
      skeleton = false,
      children,
      ...props
    },
    ref
  ) {
    const theme = useTheme();
    const popupTheme = theme?.popup ?? defaultPopupTheme;
    const popupRef = useRef<HTMLDivElement>(null);
    const anchorName = useId().replace(/:/g, '-');
    const [placed, setPlaced] = useState(UNPLACED);
    // the inner scroll box (rendered below)
    const scrollRef = useRef<HTMLDivElement>(null);
    // where the anchor was when the popup was last looked at, and whether it had moved by then
    const anchorSeenRef = useRef<{ box: Box | null; moved: boolean }>({ box: null, moved: false });
    // the max-height the popup has of its own, and what it may depend on
    const ownLimitRef = useRef({ key: '', value: 'none' });

    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
      hasExternalHandler: !!onCloseProp,
    });

    const onClose = useCallback(() => {
      onCloseProp?.();
      setOpen(false);
    }, [onCloseProp, setOpen]);

    // An open popup has no server markup: a portaled one has no target there, and one in place is
    // placed by an anchor name the client sets, so its server markup sat at the corner of its
    // containing block over the page until hydration. Both open on the first client commit.
    const hydrated = useHydrated();
    const effectiveOpen = open && !disabled && hydrated;
    // rendered at the end of <body>, the popup takes the direction, language, data-theme, seeds
    // and corner scales of its anchor's region instead of those of <body>
    const { context: portalContext } = usePortalContext(portal && effectiveOpen, () => anchorRef.current);

    const placementKey = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>,
      popupTheme.defaults as Record<string, unknown>,
      'placement'
    ) || 'placeTop';

    // strip the `place` prefix, then camelCase -> kebab: placeTopStart -> top-start
    const placement = placementKey.replace(/^place/, '').replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '') as PopupPlacement;

    const { mounted, state } = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    // Resolve the opener overlay from the anchor's DOM ancestry (not the overlay
    // registry) so nesting is known even before the parent overlay registers.
    const resolveParentOverlay = (): HTMLElement | null =>
      (anchorRef.current?.closest('.vane-overlay, .vane-popup') as HTMLElement | null) ?? null;
    // The anchor is what this popup was opened from. Recorded for as long as the popup element
    // exists (not only while open), so a dialog opened from inside it (a menu item) can send
    // focus back to the anchor after the popup has closed. Recorded before useStackingContext
    // shows the popup, which names the anchor as its source for the Tab order (topLayer.ts).
    useIsomorphicLayoutEffect(() => {
      const popup = popupRef.current;
      if (popup) setOverlayOpener(popup, () => anchorRef.current);
    }, [mounted, keepMounted, portal, hydrated, anchorRef]);
    const zIndex = useStackingContext(effectiveOpen, 'popup', popupRef, resolveParentOverlay);

    // stable ref to prevent effect dependency churn
    const onCloseRef = useRef(onClose);
    useIsomorphicLayoutEffect(() => {
      onCloseRef.current = onClose;
    });

    // dialog-style popups portal to document.body, which breaks sequential
    // focus order — when autoFocus is set (click-opened dialogs), move focus
    // into the popup on open so keyboard users can reach its content;
    // focus-return on close is the opener's responsibility
    useEffect(() => {
      // when modal, useFocusTrap below owns focus-in / trap / return
      if (!effectiveOpen || !autoFocus || modal) return;

      const raf = requestAnimationFrame(() => {
        const popup = popupRef.current;
        if (!popup || popup.contains(document.activeElement)) return;
        focusPopupContent(popup);
      });

      return () => cancelAnimationFrame(raf);
    }, [effectiveOpen, autoFocus, modal]);

    // A placeholder (skeleton) content takes no focus, so autoFocus put it on the popup itself; when
    // the content loads, focus moves on into it, unless the user has moved it since.
    const wasSkeletonRef = useRef(skeleton);
    useEffect(() => {
      const wasSkeleton = wasSkeletonRef.current;
      wasSkeletonRef.current = skeleton;
      if (!wasSkeleton || skeleton || !effectiveOpen || !autoFocus || modal) return;
      const popup = popupRef.current;
      const active = document.activeElement;
      if (popup && (active === popup || !active || active === document.body)) focusPopupContent(popup);
    }, [skeleton, effectiveOpen, autoFocus, modal]);

    // modal Popup-as-dialog: trap Tab focus, move focus in on open, return it
    // on close (mirrors Modal). A non-modal Popup keeps its lightweight autoFocus.
    useFocusTrap(popupRef, effectiveOpen && modal, { returnFocus: true, contentPending: skeleton });

    // dev-only: a dialog with no accessible name is an ARIA violation. PopupTrigger and Menu name
    // their popup by the trigger; a Popup used on its own has to be given a name.
    const needsAccessibleName = modal || role === 'dialog' || role === 'alertdialog';
    const hasAccessibleName =
      Boolean((props as Record<string, unknown>)['aria-label'])
      || Boolean((props as Record<string, unknown>)['aria-labelledby']);
    useEffect(() => {
      if (process.env.NODE_ENV !== 'production' && effectiveOpen && needsAccessibleName && !hasAccessibleName) {
        console.warn(
          'VaneUI: a Popup with a dialog role has no accessible name. Set aria-label or aria-labelledby so screen readers can announce it (PopupTrigger names the popup by its trigger).'
        );
      }
    }, [effectiveOpen, needsAccessibleName, hasAccessibleName]);

    const mergedRef = useMergedRef(ref, popupRef);

    // gated on `mounted` (not `open`) so anchor-name survives the exit transition.
    // The anchor may serve other popups too (a Tooltip and a Menu on one button), so this popup
    // adds its own name to the anchor's list and removes only that name again.
    // Checked after every commit, not only when `mounted` changes: the anchor element can be
    // replaced while the popup is open (a trigger remounted by a new key, a list row rendered again
    // after a refresh), and a name left on the old element put the popup at the viewport's corner.
    // A replaced element also bumps `anchorGeneration`, which re-runs the effects that watch it.
    const anchorElRef = useRef<{ el: HTMLElement; name: string; remove?: () => void } | null>(null);
    const [anchorGeneration, setAnchorGeneration] = useState(0);
    useIsomorphicLayoutEffect(() => {
      const el = mounted ? anchorRef.current : null;
      const name = `--${anchorName}`;
      const current = anchorElRef.current;
      if (current?.el === el && current?.name === name) return;
      current?.remove?.();
      anchorElRef.current = el
        ? { el, name, remove: supportsAnchorPositioning() ? addAnchorName(el, name) : undefined }
        : null;
      if (current && el && current.el !== el) setAnchorGeneration(generation => generation + 1);
    });
    useIsomorphicLayoutEffect(() => () => {
      anchorElRef.current?.remove?.();
      anchorElRef.current = null;
    }, []);

    /** Measures the popup and its anchor, and returns how it has to be placed, or nothing when it is. */
    const measure = (): Placed | undefined => {
      const [anchor, popup, list] = [anchorRef.current, popupRef.current, scrollRef.current];
      if (!anchor || !popup || !list) return;
      const cssAnchoring = supportsAnchorPositioning();
      const byBrowser = () => buildCssAnchorStyles(anchorName, placement, offset, matchWidth, arrow);
      if (placed.by === 'nothing' && cssAnchoring) return { by: 'browser', style: byBrowser(), placement };

      const anchorBox = anchor.getBoundingClientRect();
      const box = layoutBox(popup);
      const gap = arrow ? offset + getArrowReachPx(popup) : offset;

      const ownStyle = props.style as React.CSSProperties | undefined;
      const key = JSON.stringify([popup.className, popup.dataset.size, ownStyle, window.innerWidth, window.innerHeight]);
      if (placed.room === undefined) ownLimitRef.current = { key, value: getComputedStyle(popup).maxHeight };
      else if (ownLimitRef.current.key !== key) ownLimitRef.current = { key, value: readOwnLimit(popup, ownStyle?.maxHeight) };
      const ownLimit = ownLimitRef.current.value;

      // All the height it would take is worked out, never tried on it: that would stop a scroll of its list. A popup
      // as tall as its room would also show what its list hides; a shorter one has all its height.
      const hidden = list.scrollHeight - list.clientHeight;
      const more = hidden > 1 ? Math.max(0, Math.min(hidden, pxOf(getComputedStyle(list).maxHeight) - list.offsetHeight)) : 0;

      const seen = anchorSeenRef.current;
      seen.box ??= anchorBox;
      // the side and the edge the browser took
      const took = (seen.moved && placed.placement) || measurePlacement(anchorBox, box, placement);
      // Kept until it closes, so that its labels do not wrap as its anchor is scrolled. On the left or right of its
      // anchor it may have to be narrower, and is as wide as before where there is room for that again.
      // Only the window limits one that is given a place on the screen.
      const onScreen = !cssAnchoring || placed.by === 'screen';
      const reach = onScreen ? Infinity : placed.reach ?? Math.max(box.width, widthAt(anchorBox, took, gap));
      // One with `wFull` takes all the width there is where its anchor is now. The stylesheet tells which one does: with
      // `mobileWFull` and its siblings that depends on the window.
      const computed = getComputedStyle(popup);
      const full = !matchWidth && !ownStyle?.width && !ownStyle?.inlineSize && computed.getPropertyValue('--vane-popup-full').trim() === '1';
      const given = full ? fullWidth(anchorBox, placement, gap, pxOf(computed.minWidth, 0, 'width'), pxOf(computed.maxWidth, Infinity, 'width')) : reachNow(anchorBox, placement, gap, reach);

      // with `matchWidth` the browser keeps it as wide as its anchor, but at a place on the screen the script does
      const sizedByScript = matchWidth && onScreen;
      // One that is wider than the width it had cannot be narrower, and what the browser placed keeps its width. Any
      // other gets as narrow as what it is given now. (Between two insets on the screen the width changes with the
      // window, and without a right one it had no limit.)
      const { left = 0, right = -Infinity } = placed.style;
      const had = placed.given ?? (onScreen ? windowSize().width - Number(left) - Number(right) : 0);
      const width = sizedByScript ? matchedWidth(popup, anchorBox.width) : full ? given : box.width < had + 0.5 ? Math.min(box.width, given) : box.width;
      const beside = (tall: number) => placeBeside(anchorBox, { width, height: tall }, placement, gap);
      let height = Math.min(box.height + more, pxOf(ownLimit));
      let place = beside(height);
      if (box.height < (placed.room ?? place.room) - 1) {
        height = box.height;
        place = beside(height);
      }

      let by = cssAnchoring ? placed.by : 'screen';
      if (by === 'browser' && (height > place.room + 1 || (hidden > 1 && box.height < pxOf(ownLimit) - 1))) by = 'tie';
      // (not while the anchor moves: Chromium and Firefox have the popup in its new place a frame after a scroll)
      else if (by === 'browser' && !seen.moved && shiftedByPageScroll(anchorBox, box, placement, gap)) by = 'screen';

      const byScript = (tiedTo: string | null) => ({ ...placeByScript(tiedTo, anchorBox, place, given, ownLimit, matchWidth, full), reach });
      const next: Placed = by === 'browser'
        ? { by, style: byBrowser(), placement: took }
        : byScript(by === 'tie' ? anchorName : null);
      if (JSON.stringify(next) !== JSON.stringify(placed)) return next;
      // Tied where it belongs, and somewhere else: Firefox takes it along with the page while a sticky anchor stays,
      // and WebKit puts it one page scroll away from an anchor in a fixed box.
      return by === 'tie' && !seen.moved && !isAt(box, place.box) ? byScript(null) : undefined;
    };
    const measureRef = useRef(measure);
    useIsomorphicLayoutEffect(() => { measureRef.current = measure; });

    // Placed before it is drawn: this runs again when `placed.by` changes, and sees what the browser made of it.
    useIsomorphicLayoutEffect(() => {
      if (!mounted) setPlaced(UNPLACED);
      if (effectiveOpen) setPlaced(measure() ?? placed);
    }, [mounted, effectiveOpen, placed.by, placementKey, offset, arrow, matchWidth, anchorGeneration]);
    useIsomorphicLayoutEffect(() => {
      if (popupRef.current) endBoxTransitions(popupRef.current);
    }, [placed]);

    // An open popup is looked at again after a scroll or a resize, when it or its anchor changes size, and when the
    // layout moves its anchor. The browser moves it with the anchor, but for one at a place on the screen; the side,
    // the edge and the height for the new place are found here.
    const followRef = useRef<(() => void) | null>(null);
    useEffect(() => {
      const [anchor, popup] = [anchorRef.current, popupRef.current];
      if (!effectiveOpen || !anchor || !popup) return;
      const seen = anchorSeenRef.current;
      let scrolled = false;
      let watched = '';
      let unwatch = () => {};
      const look = () => {
        const box = anchor.getBoundingClientRect();
        seen.moved = !!seen.box && !isAt(seen.box, box);
        seen.box = box;
        if (seen.moved || scrolled) follow();
        scrolled = false;
        const margins = marginsAround(box);
        if (!seen.moved && margins !== watched) {
          unwatch();
          unwatch = watchPlace(anchor, box, margins, follow);
          watched = margins;
        }
        const next = measureRef.current();
        return next && (() => setPlaced(next));
      };
      const follow = () => lookInFrame(look);
      followRef.current = follow;
      // a scroll of its own list moves neither the popup nor its anchor
      const onScroll = ({ target }: Event) => {
        if (target instanceof Node && popup.contains(target)) return;
        scrolled = true;
        follow();
      };
      window.addEventListener('scroll', onScroll, true);
      window.addEventListener('resize', follow);
      const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(follow) : null;
      resizeObserver?.observe(popup);
      resizeObserver?.observe(anchor);
      return () => {
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', follow);
        resizeObserver?.disconnect();
        unwatch();
        stopLooking(look);
        followRef.current = null;
        anchorSeenRef.current = { box: null, moved: false };
      };
    }, [effectiveOpen, anchorRef, anchorGeneration]);
    // and after each render, which may bring a new limit
    useEffect(() => { followRef.current?.(); });

    // only the topmost floating element closes on Escape. A modal popup that does not close on
    // Escape still takes its turn, doing nothing, so Escape cannot close a dialog beneath it.
    useEffect(() => {
      if (!effectiveOpen || (!closeOnEscape && !modal)) return;
      return pushEscapeHandler(closeOnEscape ? () => onCloseRef.current?.() : ignoreEscape, popupRef.current);
    }, [effectiveOpen, closeOnEscape, modal]);

    // register in the shared overlay stack so nested popups know their lineage:
    // the parent is resolved from the anchor's DOM ancestry (a child popup's
    // trigger lives inside its parent's content), which — unlike the registry —
    // works even before the parent overlay registers (child effects run first).
    useEffect(() => {
      if (!effectiveOpen) return;
      const popup = popupRef.current;
      if (!popup) return;
      const unregister = registerOverlay(popup, resolveParentOverlay());
      // its content follows the anchor in the Tab order, also where the browser cannot do it
      const releaseTabOrder = retainPopupTabOrder();
      return () => {
        releaseTabOrder();
        unregister();
      };
    }, [effectiveOpen, anchorRef]);

    useEffect(() => {
      if (!effectiveOpen || !closeOnClickOutside) return;

      const handleClickOutside = (event: MouseEvent) => {
        const target = event.target as Node;
        const popup = popupRef.current;
        const anchor = anchorRef.current;

        // "inside" includes any portaled child popup in this popup's family —
        // interacting with a submenu/nested popup must not close its parent.
        if ((popup && isInOverlayFamily(target, popup)) || anchor?.contains(target)) {
          return;
        }

        // lets a Modal whose backdrop takes the click that follows know this press closed a layer
        // above it; a tooltip only describes its trigger and is not a layer
        if (popup && role !== 'tooltip') recordOutsidePressDismissal(event, popup);
        onCloseRef.current?.();
      };

      // defer attach to avoid closing on the click that opened the popup
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 0);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [effectiveOpen, closeOnClickOutside, anchorRef, role]);

    // The scroll box of a plain-content popup is a tab stop only while it is one a keyboard needs:
    // its content overflows and holds no control of its own to scroll it into view (the rule
    // browsers apply to scroll boxes). Always one, it was an empty stop between the anchor and the
    // popup's first control.
    const scrollMayTakeFocus = !(role && (COMPOSITE_ROLES.includes(role) || role === 'tooltip'));
    useEffect(() => {
      const box = scrollRef.current;
      if (!box || !effectiveOpen || !scrollMayTakeFocus) return;
      const update = () => {
        const overflows = box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;
        // written only when it changes: the observer below sees the box's own attribute too
        const stop = overflows && getTabStops(box).length === 0;
        if (stop && box.getAttribute('tabindex') !== '0') box.setAttribute('tabindex', '0');
        else if (!stop && box.hasAttribute('tabindex')) box.removeAttribute('tabindex');
      };
      update();
      const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
      const observeSizes = () => {
        resizeObserver?.disconnect();
        resizeObserver?.observe(box);
        for (const child of Array.from(box.children)) resizeObserver?.observe(child);
      };
      observeSizes();
      const mutationObserver = typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => { observeSizes(); update(); })
        : null;
      mutationObserver?.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'tabindex', 'hidden', 'inert'] });
      return () => {
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        box.removeAttribute('tabindex');
      };
    }, [effectiveOpen, scrollMayTakeFocus]);

    const [isDetached, setIsDetached] = useState(false);
    useEffect(() => {
      if (!hideWhenDetached || !effectiveOpen || typeof IntersectionObserver === 'undefined') {
        setIsDetached(false);
        return;
      }

      const anchor = anchorRef.current;
      if (!anchor) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsDetached(!entry.isIntersecting);
        },
        { threshold: 0 }
      );

      observer.observe(anchor);
      return () => observer.disconnect();
    }, [hideWhenDetached, effectiveOpen, anchorRef, anchorGeneration]);

    if (!mounted && !keepMounted) return null;

    const isHidden = !mounted && keepMounted;

    const popupId = props.id || `popup-${anchorName}`;

    // a consumer style merges with the positioning style instead of replacing it; the position wins
    const style = {
      '--z-index': zIndex,
      ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
      ...(portal ? portalContext?.style : undefined),
      ...props.style,
      ...placed.style,
    } as React.CSSProperties;
    // `skeleton` makes the content a placeholder, not the popup: an inert popup could not take
    // focus, and the placeholder pulse replaced its open animation
    const busy = skeleton && (props as Record<string, unknown>)['aria-busy'] === undefined ? { 'aria-busy': true } : {};
    // A popup that is closing (its exit animation) takes no focus or clicks: its content would
    // otherwise still follow the anchor in the Tab order, and focus that went there would be lost
    // when it unmounts. Set from the render after the one that closes it, once the closing effects
    // have sent focus back to the anchor.
    const closing = state === 'exiting' && !effectiveOpen;
    const ownWidth = hasOwnPopupWidth(matchWidth, props.style, props.className) ? { 'data-own-width': '' } : undefined;
    const mergedProps = { ...busy, ...(portal ? portalContextAttributes(portalContext) : undefined), ...props, ...ownWidth, ...(closing ? INERT_PROPS : undefined), style, id: popupId, role, ...(modal ? { 'aria-modal': true } : {}), ...anchorSelfProps(placement), ...(isDetached ? { pointerEventsNone: true } : {}) };

    const content = (
      <ThemedComponent
        ref={mergedRef}
        theme={popupTheme}
        className={isHidden ? 'hidden' : isDetached ? 'invisible' : undefined}
        data-state={isHidden ? undefined : state}
        data-placement={placed.placement || undefined}
        aria-hidden={(isHidden || isDetached) || undefined}
        {...mergedProps}
      >
        {/* Inner scroll box so clamping never clips the arrow (on the outer, overflow-visible box); a tab stop while it overflows with no control in it (the effect above). */}
        <div ref={scrollRef} className="vane-popup-scroll" {...(skeleton ? SKELETON_PLACEHOLDER_PROPS : undefined)}>{children}</div>
        {arrow && (
          <div className="vane-popup-arrow" aria-hidden="true" />
        )}
      </ThemedComponent>
    );

    if (portal) {
      // SSR: the portal target can't exist server-side, and rendering the
      // content inline would hydrate differently than the client (which
      // portals to document.body) - render nothing; portaled content
      // appears after hydration
      // false on the server and on the hydrating render; also covers keepMounted content
      if (!hydrated) {
        return null;
      }
      return createPortal(content, document.body);
    }

    return content;
  }
);

Popup.displayName = 'Popup';
