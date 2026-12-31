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
import { listenForNewPresses } from '../../utils/newPress';
import { addAnchorName } from '../../utils/anchorName';
import { INERT_PROPS, SKELETON_PLACEHOLDER_PROPS } from '../../utils/inertProps';
import { fullWidth, isMisplaced, measurePlacement, placeBeside, placeOnScreen, reachNow, shiftedByPageScroll, tieTo, widthAt, windowSize, type Box, type PopupPlacement, type Size } from './popupPlacement';
import { lookInFrame, stopLooking } from './lookInFrame';

/** The browser places an open popup; the script places one that scrolls inside or is in the wrong place. */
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

// top/bottom span the row so that a wide popup is not cut to its anchor; the default alignment fits RTL.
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

// The tip of the turned square reaches size * 0.7071 past the edge, and the gap grows by that.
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

/** A popup's place is never animated, also where the app has a transition on everything. */
function endBoxTransitions(popup: HTMLElement) {
  popup.getAnimations?.().forEach((animation) => {
    const { transitionProperty } = animation as CSSTransition;
    if (/^(top|right|bottom|left|width|height|max-height|margin-\w+)$/.test(transitionProperty)) animation.finish();
  });
}

/** The box in the layout: while it opens, the bounding box is smaller. */
function layoutBox(popup: HTMLElement): Box {
  endBoxTransitions(popup);
  const rect = popup.getBoundingClientRect();
  const style = getComputedStyle(popup);
  if (style.transform === 'none') return rect;
  // rounded up to the 64th of a pixel layouts use: a hair narrower than its words, a popup would wrap them
  const roundUp = (size: number) => Math.ceil(size * 64) / 64;
  const width = roundUp(parseFloat(style.width) || rect.width);
  const height = roundUp(parseFloat(style.height) || rect.height);
  // scaled from its centre, or from where the app says
  const [x = width / 2, y = height / 2] = (style.transformOrigin?.match(/-?[\d.]+px/g) ?? []).map(parseFloat);
  const left = rect.left + (rect.width - width) * (x / width || 0);
  const top = rect.top + (rect.height - height) * (y / height || 0);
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

/** The popup's own max-height, hidden by the script's. Its height stays, or a scroll of its list would stop. */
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

/** Whether the app has a say in the place of its popup, or gives it a size the script would not. */
function hasOwnPlace(popup: HTMLElement, placement: PopupPlacement, gap: number, full: boolean): boolean {
  const style = getComputedStyle(popup);
  const total = (prefix: string) => ['top', 'right', 'bottom', 'left']
    .reduce((sum, side) => sum + Math.abs(parseFloat(style.getPropertyValue(prefix + side)) || 0), 0);
  // While it opens the library scales it: `matrix(0.95, 0, 0, 0.95, 0, 0)`.
  const [scale = 1, , , , x, y] = (style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
  const isMoved = style.position === 'absolute' || total('') > 0 || Math.abs(total('margin-') - Math.abs(gap)) > 0.5
    || !!x || !!y || !!popup.style.transform || !/^(none)?$/.test(style.translate ?? '');
  // The browser turns the values of the library round where it flips the popup, and Firefox adds `span-all`.
  const turned = (values: (string | undefined)[]) => values.join().replace(/auto|span-all /g, '').replace(/left|right/g, 'x').replace(/top|bottom/g, 'y').replace(/(flex-)?(start|end)/g, 'edge');
  const isAligned = turned([style.getPropertyValue('position-area'), style.alignSelf, style.justifySelf])
    !== turned([popup.style.getPropertyValue('position-area'), getAnchorStyles(placement).alignSelf, '']);
  const styles = popup.computedStyleMap?.();
  const isPart = (size: 'width' | 'height') => `${styles?.get(size) ?? popup.style[size]}`.includes('%');
  // (without a layout, as in a test, it has no `offsetWidth`)
  const isZoomed = popup.offsetWidth > 0 && Math.abs(popup.getBoundingClientRect().width / scale - popup.offsetWidth) >= 1;
  return isMoved || isAligned || isPart('height') || (!full && isPart('width')) || isZoomed;
}

/** Has the browser look for the anchor of a popup again, which it does for one that had none in a layout. */
function findAnchorAgain(popup: HTMLElement): void {
  const name = popup.style.getPropertyValue('position-anchor');
  popup.style.setProperty('position-anchor', 'none');
  popup.getBoundingClientRect();
  popup.style.setProperty('position-anchor', name);
}

/** The margins that cut the window down to `box`. */
function marginsAround(box: Box): string {
  const { width, height } = windowSize();
  return [box.top, width - box.right, height - box.bottom, box.left].map(inset => `${-Math.floor(inset)}px`).join(' ');
}

/** Calls `onMove` when the layout moves `anchor`, which no event tells: less of it shows in `rootMargin`. */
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

// Chrome tries at most five options, so an edge-aligned popup has five. The capped ones are in rules.css.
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

// The alignment is set by props (see anchorSelfProps).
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

/** The style of a popup placed by script, tied to its anchor by name or at a place on the screen. */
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
  // One as wide as its anchor is level with both edges, so its box does not tell which edge it was given.
  return { by: tiedTo ? 'tie' : 'screen', style, placement: !tiedTo && placement.includes('-') ? placement : name, room, given: tiedTo ? given : undefined };
}

// Width styles an app can give a popup.
const OWN_WIDTH_STYLES = ['width', 'maxWidth', 'inlineSize', 'maxInlineSize'] as const;
const MAX_WIDTH_CLASS = /(?:^|\s)(?:\S+:)?!?max-w-/;

/** Whether it has a width of its own, so that the rule that grows a popup to its content skips it. */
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

// Roles whose items take the focus, so the scroll box must be no tab stop.
const COMPOSITE_ROLES = ['menu', 'menubar', 'listbox', 'tree', 'treegrid', 'grid', 'tablist', 'radiogroup'];

// Focuses the first control, or the popup itself when nothing in it takes focus.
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
    // where the anchor was at the last look, whether it had moved by then, and whether the popup went with it
    const anchorSeenRef = useRef<{ box: Box | null; moved: boolean; distance?: number[]; mayBeLost?: boolean; isLost?: boolean }>({ box: null, moved: false });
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

    // Open popups are not in the server markup, as nothing could place them there.
    const hydrated = useHydrated();
    const effectiveOpen = open && !disabled && hydrated;
    // the direction, language and data-theme of the anchor's region, not those of <body>
    const { context: portalContext } = usePortalContext(portal && effectiveOpen, () => anchorRef.current);

    const placementKey = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>,
      popupTheme.defaults as Record<string, unknown>,
      'placement'
    ) || 'placeTop';

    // strip the `place` prefix, then camelCase -> kebab: placeTopStart -> top-start
    const placement = placementKey.replace(/^place/, '').replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '') as PopupPlacement;

    const { mounted, state } = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    // From the anchor's ancestors, not the registry, since the parent may register later.
    const resolveParentOverlay = (): HTMLElement | null =>
      (anchorRef.current?.closest('.vane-overlay, .vane-popup') as HTMLElement | null) ?? null;
    // Kept while the popup element exists, so a dialog opened from it can return the focus to the anchor.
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

    // a dialog at the end of <body> is far from its trigger in the Tab order, so focus moves into it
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

    // When the content has loaded, focus moves on into it, unless the user has moved it since.
    const wasSkeletonRef = useRef(skeleton);
    useEffect(() => {
      const wasSkeleton = wasSkeletonRef.current;
      wasSkeletonRef.current = skeleton;
      if (!wasSkeleton || skeleton || !effectiveOpen || !autoFocus || modal) return;
      const popup = popupRef.current;
      const active = document.activeElement;
      if (popup && (active === popup || !active || active === document.body)) focusPopupContent(popup);
    }, [skeleton, effectiveOpen, autoFocus, modal]);

    // a modal popup traps the focus as a Modal does; any other only takes autoFocus
    useFocusTrap(popupRef, effectiveOpen && modal, { returnFocus: true, contentPending: skeleton });

    // dev only: a dialog needs a name, and only PopupTrigger and Menu give one by themselves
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

    // Checked after every commit, since the anchor can be replaced while open, and shared with other popups.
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

      // Worked out, not tried: a change of height would stop a scroll of the list.
      const hidden = list.scrollHeight - list.clientHeight;
      const more = hidden > 1 ? Math.max(0, Math.min(hidden, pxOf(getComputedStyle(list).maxHeight) - list.offsetHeight)) : 0;

      const seen = anchorSeenRef.current;
      seen.box ??= anchorBox;
      // the side and the edge the browser took
      const took = (seen.moved && placed.placement) || measurePlacement(anchorBox, box, placement);
      // The width it may take is kept while it is open, so its labels do not wrap again as the anchor is scrolled.
      const onScreen = !cssAnchoring || placed.by === 'screen';
      const reach = onScreen ? Infinity : placed.reach ?? Math.max(box.width, widthAt(anchorBox, took, gap));
      // With `wFull` it takes the width there is; read from the stylesheet, since `mobileWFull` depends on the window.
      const computed = getComputedStyle(popup);
      const full = !matchWidth && !ownStyle?.width && !ownStyle?.inlineSize && computed.getPropertyValue('--vane-popup-full').trim() === '1';
      const given = full ? fullWidth(anchorBox, placement, gap, pxOf(computed.minWidth, 0, 'width'), pxOf(computed.maxWidth, Infinity, 'width')) : reachNow(anchorBox, placement, gap, reach);

      // with `matchWidth` the browser keeps it as wide as its anchor, but at a place on the screen the script does
      const sizedByScript = matchWidth && onScreen;
      // One wider than it was given cannot be narrower and keeps its width; any other takes no more than given now.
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
      else if (by === 'browser' && !seen.moved && isMisplaced(anchorBox, box, placement, gap) && !hasOwnPlace(popup, placement, gap, full)) by = 'tie';

      const distance = [box.left - anchorBox.left, box.top - anchorBox.top];
      seen.isLost = by === 'browser' && !!seen.mayBeLost && !seen.moved && !!seen.distance?.some((was, axis) => Math.abs(was - distance[axis]) > 0.5);
      if (!seen.mayBeLost || !seen.distance) seen.distance = distance;

      const byScript = (tiedTo: string | null) => ({ ...placeByScript(tiedTo, anchorBox, place, given, ownLimit, matchWidth, full), reach });
      const next: Placed = by === 'browser'
        ? { by, style: byBrowser(), placement: took }
        : byScript(by === 'tie' ? anchorName : null);
      if (JSON.stringify(next) !== JSON.stringify(placed)) return next;
      // Tied, but not where it belongs: Firefox moves it off a sticky anchor, and WebKit off one in a fixed box.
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

    // Looked at again after a scroll, a resize, or a move of its anchor, to find its side, edge and height.
    const followRef = useRef<(() => void) | null>(null);
    useEffect(() => {
      const [anchor, popup] = [anchorRef.current, popupRef.current];
      if (!effectiveOpen || !anchor || !popup) return;
      const seen = anchorSeenRef.current;
      // Chromium loses an anchor in a popup that still grows, and Firefox one in a popup that the page scrolls.
      const parent = resolveParentOverlay();
      seen.mayBeLost = !!parent && parent.dataset.state !== 'entered';
      let scrolled = false;
      let watched = '';
      let unwatch = () => {};
      const look = () => {
        const box = anchor.getBoundingClientRect();
        seen.moved = !!seen.box && !isAt(seen.box, box);
        seen.box = box;
        const settled = !seen.moved && !scrolled && parent?.dataset.state !== 'entering';
        if (!settled) follow();
        scrolled = false;
        const margins = marginsAround(box);
        if (!seen.moved && margins !== watched) {
          unwatch();
          unwatch = watchPlace(anchor, box, margins, follow);
          watched = margins;
        }
        const next = measureRef.current();
        if (settled) seen.mayBeLost = false;
        if (!seen.isLost) return next && (() => setPlaced(next));
        return () => {
          findAnchorAgain(popup);
          const found = measureRef.current();
          if (found) setPlaced(found);
        };
      };
      const follow = () => lookInFrame(look);
      followRef.current = follow;
      // a scroll of its own list moves neither the popup nor its anchor
      const onScroll = ({ target }: Event) => {
        if (target instanceof Node && popup.contains(target)) return;
        scrolled = true;
        seen.mayBeLost = !!parent;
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

    // only the topmost closes; a modal one that does not close on Escape still takes the key
    useEffect(() => {
      if (!effectiveOpen || (!closeOnEscape && !modal)) return;
      return pushEscapeHandler(closeOnEscape ? () => onCloseRef.current?.() : ignoreEscape, popupRef.current);
    }, [effectiveOpen, closeOnEscape, modal]);

    // The parent comes from the anchor's ancestors, since child effects run before the parent registers.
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

    const handlePress = (event: MouseEvent) => {
      const target = event.target as Node;
      const popup = popupRef.current;
      // a press in a popup opened from this one is inside too
      if ((popup && isInOverlayFamily(target, popup)) || anchorRef.current?.contains(target)) return;

      // tells a Modal that the press closed a layer above it; a tooltip is no layer
      if (popup && role !== 'tooltip') recordOutsidePressDismissal(event, popup);
      onCloseRef.current?.();
    };
    // In a ref, so that a render in the middle of a press does not start the listening again.
    const handlePressRef = useRef(handlePress);
    useIsomorphicLayoutEffect(() => { handlePressRef.current = handlePress; });
    useEffect(() => {
      if (!effectiveOpen || !closeOnClickOutside) return;
      return listenForNewPresses((event) => handlePressRef.current(event));
    }, [effectiveOpen, closeOnClickOutside]);

    // A tab stop only when it overflows and holds no control, or it is an empty stop before the first control.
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
    // `skeleton` makes the content a placeholder, not the popup: an inert popup could take no focus
    const busy = skeleton && (props as Record<string, unknown>)['aria-busy'] === undefined ? { 'aria-busy': true } : {};
    // While it closes it takes no focus: focus that went in would be lost when it unmounts.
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
        {/* A box of its own, so that a height limit never cuts off the arrow. */}
        <div ref={scrollRef} className="vane-popup-scroll" {...(skeleton ? SKELETON_PLACEHOLDER_PROPS : undefined)}>{children}</div>
        {arrow && (
          <div className="vane-popup-arrow" aria-hidden="true" />
        )}
      </ThemedComponent>
    );

    if (portal) {
      // nothing on the server and in the hydrating render: there is no portal target, and the markup would differ
      if (!hydrated) {
        return null;
      }
      return createPortal(content, document.body);
    }

    return content;
  }
);

Popup.displayName = 'Popup';
