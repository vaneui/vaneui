import { forwardRef, useRef, useState, useEffect, useCallback, useId } from 'react';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { createPortal, flushSync } from 'react-dom';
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
import { measurePlacement, placeWithoutAnchor, sameSpot, shiftedByPageScroll, type Box, type PopupPlacement } from './popupPlacement';

// the position styles of a popup that has not been placed yet
const UNPLACED: React.CSSProperties = {};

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

/** The box the popup has in the layout: the open animation draws it smaller around its centre, which
 *  its bounding box shows. */
function layoutBox(popup: HTMLElement): Box {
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

/** The size a popup would have without the max-height the script gave it, with only its own (`ownMaxHeight`: the
 *  one in its `style`), and that limit, which may come from a class too. Its width is the one it has now: a
 *  scroll bar takes some. */
function ownSize(popup: HTMLElement, scrollBox: HTMLElement, ownMaxHeight: React.CSSProperties['maxHeight']) {
  const { width } = layoutBox(popup);
  const { scrollTop } = scrollBox;
  const given = popup.style.maxHeight;
  popup.style.maxHeight = typeof ownMaxHeight === 'number' ? `${ownMaxHeight}px` : ownMaxHeight ?? '';
  const { height } = layoutBox(popup);
  const { maxHeight } = getComputedStyle(popup);
  popup.style.maxHeight = given;
  // a taller box has less to scroll
  if (scrollBox.scrollTop !== scrollTop) scrollBox.scrollTop = scrollTop;
  return { width, height, maxHeight };
}

function sameStyle(a: React.CSSProperties, b: React.CSSProperties): boolean {
  const keys = Object.keys(a) as (keyof React.CSSProperties)[];
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key]);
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
// (@position-try rules in rules.css): as tall as the room on the roomier side, scrolling inside.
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

/** Whether the room beside its anchor makes the popup scroll (a capped @position-try option placed it): its
 *  content is taller than its scroll box, and neither of the two is as tall as a max-height of its own lets it
 *  be. Computed heights, which the open animation does not scale. */
function isCapped(popup: HTMLElement, scrollBox: HTMLElement): boolean {
  return scrollBox.scrollHeight > scrollBox.clientHeight + 1 && [popup, scrollBox].every(el => {
    const { height, maxHeight } = getComputedStyle(el);
    return !(parseFloat(height) >= parseFloat(maxHeight) - 1);
  });
}

/** The box a pinned popup keeps: fixed to the screen where the browser put it, with no position
 *  options left to run. */
function pinnedStyle(box: Box): React.CSSProperties {
  return {
    position: 'fixed',
    positionArea: 'none',
    positionTryFallbacks: 'none',
    top: box.top,
    left: box.left,
    right: 'auto',
    bottom: 'auto',
    width: box.width,
    height: box.height,
    boxSizing: 'border-box',
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
  } as React.CSSProperties;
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
    const [resolvedPlacement, setResolvedPlacement] = useState<PopupPlacement | null>(null);
    const [positionStyles, setPositionStyles] = useState(UNPLACED);
    // set when the browser misplaces this popup on the CSS anchor path (shiftedByPageScroll)
    const [scriptPlacement, setScriptPlacement] = useState(false);
    // The box a popup taller than the room beside its anchor was given by a capped @position-try
    // option, held in place (PINNED BOX below). The ref mirrors it for the event handlers.
    const [pinned, setPinned] = useState<Box | null>(null);
    const pinnedRef = useRef<Box | null>(null);
    const pin = useCallback((box: Box | null) => {
      pinnedRef.current = box;
      setPinned(box);
    }, []);
    // the inner scroll box (rendered below)
    const scrollRef = useRef<HTMLDivElement>(null);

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

    const gapTo = useCallback((popup: HTMLElement) => (arrow ? offset + getArrowReachPx(popup) : offset), [arrow, offset]);

    // without anchor positioning: place the popup, and write its style only when something moved
    const ownMaxHeight = (props.style as React.CSSProperties | undefined)?.maxHeight;
    const placeFallback = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      const box = scrollRef.current;
      if (!anchor || !popup || !box) return;
      const { maxHeight, ...size } = ownSize(popup, box, ownMaxHeight);
      const next = placeWithoutAnchor(anchor.getBoundingClientRect(), size, maxHeight, placement, gapTo(popup), matchWidth);
      setPositionStyles(prev => (sameStyle(prev, next.style) ? prev : next.style));
      setResolvedPlacement(next.placement);
    }, [anchorRef, placement, gapTo, matchWidth, ownMaxHeight]);

    const isShifted = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      return !!anchor && !!popup && shiftedByPageScroll(anchor.getBoundingClientRect(), layoutBox(popup), placement, gapTo(popup));
    }, [anchorRef, placement, gapTo]);
    // CSS-anchor path, once the browser has placed the popup: read the side it took (it may have flipped via
    // position-try after our styles were applied), and hold a capped popup there (PINNED BOX below).
    const measureCssPlacement = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      if (!anchor || !popup || !scrollRef.current) return;
      if (isShifted()) {
        setScriptPlacement(true);
        // the script measures the popup without what the browser made of it
        setPositionStyles(UNPLACED);
        return;
      }
      const box = layoutBox(popup);
      setResolvedPlacement(measurePlacement(anchor.getBoundingClientRect(), box, placement));
      if (!pinnedRef.current && isCapped(popup, scrollRef.current)) pin(box);
    }, [anchorRef, placement, isShifted, pin]);

    const cssAnchoring = supportsAnchorPositioning() && !scriptPlacement;

    useIsomorphicLayoutEffect(() => {
      // a popup that closes stays where it is held while it animates out; the browser places its next opening
      if (!effectiveOpen) setScriptPlacement(false);
      if (!effectiveOpen || !anchorRef.current) return;
      if (pinnedRef.current) pin(null);

      if (cssAnchoring) {
        setPositionStyles(buildCssAnchorStyles(anchorName, placement, offset, matchWidth, arrow));
        setResolvedPlacement(placement); // optimistic; corrected post-layout by measureCssPlacement
      } else {
        placeFallback();
      }
      // (Without `placeFallback`, which also follows the popup's own max-height: the effect below places the popup
      // again for a new one, and keeps its scroll position.)
    }, [effectiveOpen, anchorRef, anchorName, placementKey, offset, matchWidth, arrow, cssAnchoring, pin]);

    // PINNED BOX: a popup taller than the room on both sides of its anchor takes a capped
    // @position-try option (rules.css) and scrolls inside. WebKit runs the options again from the
    // first one on every style change inside the popup (an item's hover or focus, the scroll fade),
    // and the first option is uncapped, so the scroll box stopped overflowing and lost its scroll
    // position: a long menu jumped back to its top, and End focused an item out of view. So a capped
    // popup keeps the box the browser gave it, with no options left to run. It is held from before its
    // first frame: this runs in the commit that puts the position styles on it, and only there (with
    // any other dependency it would also measure a popup that still has the styles of its last opening).
    useIsomorphicLayoutEffect(() => {
      if (effectiveOpen && cssAnchoring && positionStyles !== UNPLACED) measureCssPlacement();
    }, [positionStyles]);

    // Follow the anchor after layout, on every scroll and resize and when the popup changes size. On
    // the CSS path the browser moves the popup and this reads the side it took (B1/B4), which drives
    // the arrow and data-placement; without anchor positioning the popup is placed again.
    // All of it runs in animation frames. The one after a scroll or resize still comes before the browser
    // draws, and React can render in it at once, which it cannot in an event that an app sends from an effect.
    useEffect(() => {
      if (!effectiveOpen) return;

      const place = cssAnchoring ? measureCssPlacement : placeFallback;
      let frame = 0;
      const nextFrame = (callback: () => void) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(callback);
      };
      // A held popup (PINNED BOX above) does not follow its anchor. This lets it go, so that the browser places
      // it for the room it has now, and tells whether it has done so at once. WebKit has: the list cannot be
      // at its end any more, since less of it scrolls, or nothing, under the first, uncapped option (nor can
      // a list whose rows all fit now). Chromium and Firefox place it in the frame they draw next.
      const letGo = (box: HTMLElement) => {
        box.scrollTop = box.scrollHeight;
        const end = box.scrollTop;
        flushSync(() => pin(null));
        const rest = box.scrollHeight - box.clientHeight;
        return box.scrollTop < (rest > 1 ? Math.min(end, rest) : end) - 1;
      };
      // Does something that may move the list, and scrolls it back before anything is drawn, also where the
      // app animates scrolling (`scroll-behavior: smooth`).
      const keepScroll = (work: (box: HTMLElement) => void) => {
        const box = scrollRef.current;
        if (!box) return;
        box.style.setProperty('scroll-behavior', 'auto', 'important');
        const { scrollTop } = box;
        work(box);
        if (box.scrollTop !== scrollTop) box.scrollTop = scrollTop;
        box.style.removeProperty('scroll-behavior');
      };
      const look = () => keepScroll(() => flushSync(place));
      let anchorBox = anchorRef.current?.getBoundingClientRect();
      const update = () => keepScroll((box) => {
        const popup = popupRef.current;
        const last = anchorBox;
        anchorBox = anchorRef.current?.getBoundingClientRect();
        if (!popup || !anchorBox) return;
        // Capped only now, or let go for the event before this one: Chromium and Firefox choose the
        // side and the height again only for a popup that was drawn held, so it is held for a frame.
        if (cssAnchoring && !pinnedRef.current && isCapped(popup, box)) {
          flushSync(() => pin(layoutBox(popup)));
          nextFrame(update);
          return;
        }
        // Looked at in the next frame, when it is drawn where it goes, or its anchor is, in a popup that moves
        // then too. (Asked for first: when the script takes over below, this effect ends and cancels it.)
        nextFrame(look);
        // And now, if it is in its new place already, or its anchor stands still: a popup whose anchor moved is
        // still where it was in Chromium and Firefox, and looks shifted.
        const still = !cssAnchoring || (!!last && sameSpot(last, anchorBox));
        if (pinnedRef.current ? letGo(box) || (still && isShifted()) : still) flushSync(place);
      });
      const follow = () => nextFrame(update);
      const onScroll = (event: Event) => {
        // Content that scrolls inside a popup moves only what is anchored in it: neither this popup, by
        // its own content, nor one that has nothing to do with the popup that scrolls. (Two long popups
        // would answer each other forever: scrolling the content back is a scroll too.)
        const scrolled = event.target instanceof Element ? event.target.closest<HTMLElement>('.vane-popup') : null;
        if (scrolled && !(anchorRef.current && isInOverlayFamily(anchorRef.current, scrolled))) return;
        follow();
      };
      // On the CSS path a popup is looked at again when its content takes another height: rows that
      // arrive late make it scroll, a filter that leaves three makes it fit. (A change of sizes in the
      // observer itself, not in the next frame, makes the browser report an error.)
      let contentHeight = scrollRef.current?.scrollHeight;
      const onContentResize = () => {
        const height = scrollRef.current?.scrollHeight;
        if (height === contentHeight) return;
        contentHeight = height;
        follow();
      };
      // Placed again once the open animation is over (`state`, since an animation that is cut off sends no
      // animationend): Chromium keeps to the capped option, also for the three rows a filter leaves,
      // until the popup has been held after a frame drawn without a hold and without an animation.
      nextFrame(state === 'entered' ? update : look);
      const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(cssAnchoring ? onContentResize : follow) : null;
      const box = scrollRef.current;
      const watched = cssAnchoring ? [box, ...Array.from(box?.children ?? [])] : [popupRef.current];
      for (const el of watched) if (el) resizeObserver?.observe(el);
      window.addEventListener('scroll', onScroll, true);
      window.addEventListener('resize', follow);

      return () => {
        cancelAnimationFrame(frame);
        resizeObserver?.disconnect();
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', follow);
      };
    }, [effectiveOpen, state, measureCssPlacement, isShifted, placeFallback, cssAnchoring, anchorRef, pin]);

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
      ...positionStyles,
      ...(pinned && cssAnchoring ? pinnedStyle(pinned) : undefined),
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
        data-placement={resolvedPlacement || undefined}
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
