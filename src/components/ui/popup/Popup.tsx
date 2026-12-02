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
import { pushEscapeHandler, ignoreEscape } from '../../utils/escapeStack';
import { getFocusableElements, useFocusTrap } from '../../utils/focusTrap';
import { registerOverlay, isInOverlayFamily, setOverlayOpener, recordOutsidePressDismissal } from '../../utils/overlayStack';
import { addAnchorName } from '../../utils/anchorName';
import { SKELETON_PLACEHOLDER_PROPS } from '../../utils/inertProps';

type PopupPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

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
  if (placement.startsWith('top')) {
    return { marginBottom: gap };
  }
  if (placement.startsWith('bottom')) {
    return { marginTop: gap };
  }
  if (placement.startsWith('left')) {
    return { marginRight: gap };
  }
  if (placement.startsWith('right')) {
    return { marginLeft: gap };
  }
  return {};
}

function flipBlock(placement: PopupPlacement): PopupPlacement {
  if (placement.startsWith('top')) return placement.replace('top', 'bottom') as PopupPlacement;
  if (placement.startsWith('bottom')) return placement.replace('bottom', 'top') as PopupPlacement;
  return placement;
}

function flipInline(placement: PopupPlacement): PopupPlacement {
  if (placement.startsWith('left')) return placement.replace('left', 'right') as PopupPlacement;
  if (placement.startsWith('right')) return placement.replace('right', 'left') as PopupPlacement;
  return placement;
}

function calcPosition(
  anchorRect: DOMRect,
  popupRect: DOMRect,
  placement: PopupPlacement,
  offset: number
): { top: number; left: number } {
  let top = 0;
  let left = 0;

  if (placement.startsWith('top')) {
    top = anchorRect.top - popupRect.height - offset;
  } else if (placement.startsWith('bottom')) {
    top = anchorRect.bottom + offset;
  } else if (placement.startsWith('left') || placement.startsWith('right')) {
    if (placement.endsWith('-start')) {
      top = anchorRect.top;
    } else if (placement.endsWith('-end')) {
      top = anchorRect.bottom - popupRect.height;
    } else {
      top = anchorRect.top + (anchorRect.height - popupRect.height) / 2;
    }
  }

  if (placement.startsWith('left')) {
    left = anchorRect.left - popupRect.width - offset;
  } else if (placement.startsWith('right')) {
    left = anchorRect.right + offset;
  } else if (placement.startsWith('top') || placement.startsWith('bottom')) {
    if (placement.endsWith('-start')) {
      left = anchorRect.left;
    } else if (placement.endsWith('-end')) {
      left = anchorRect.right - popupRect.width;
    } else {
      left = anchorRect.left + (anchorRect.width - popupRect.width) / 2;
    }
  }

  return { top, left };
}

// Does `pos` overflow the viewport on the placement's MAIN axis only?
function overflowsMainAxis(
  pos: { top: number; left: number },
  popupRect: DOMRect,
  isBlockAxis: boolean,
): boolean {
  return isBlockAxis
    ? pos.top < 0 || pos.top + popupRect.height > window.innerHeight
    : pos.left < 0 || pos.left + popupRect.width > window.innerWidth;
}

// Strategy: flip only along the MAIN axis (and only when it overflows), then
// shift the cross axis + clamp the main axis. A pure cross-axis overflow
// (e.g. horizontal for a top/bottom popup) is fixed by shifting, never by a
// spurious flip to the opposite side.
function getJsPosition(
  anchorRect: DOMRect,
  popupRect: DOMRect,
  placement: PopupPlacement,
  offset: number
): { top: number; left: number; resolvedPlacement: PopupPlacement } {
  const isBlockAxis = placement.startsWith('top') || placement.startsWith('bottom');
  let resolved = placement;
  const pos = calcPosition(anchorRect, popupRect, placement, offset);

  if (overflowsMainAxis(pos, popupRect, isBlockAxis)) {
    const flipped = isBlockAxis ? flipBlock(placement) : flipInline(placement);
    if (flipped !== placement) {
      const flippedPos = calcPosition(anchorRect, popupRect, flipped, offset);
      if (!overflowsMainAxis(flippedPos, popupRect, isBlockAxis)) {
        resolved = flipped;
        pos.top = flippedPos.top;
        pos.left = flippedPos.left;
      }
    }
  }

  pos.left = Math.max(0, Math.min(pos.left, window.innerWidth - popupRect.width));
  pos.top = Math.max(0, Math.min(pos.top, window.innerHeight - popupRect.height));
  return { ...pos, resolvedPlacement: resolved };
}

// Menus only. A menu grows with its items, and when it has more of them than there is room for
// beside its anchor it scrolls inside itself: rules.css caps the menu's scroll box at
// --popup-scroll-max-height, which is set here. The cap is the room on the roomier side of the
// anchor, so a menu that fits on either side is never capped and the flip to the other side still
// finds a place that fits.
const SCROLL_CAP_PROPERTY = '--popup-scroll-max-height';

function getAvailableHeight(anchorRect: DOMRect, placement: PopupPlacement, gap: number): number {
  // the area a fixed element is laid out in: the window without a horizontal scrollbar
  const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
  if (placement.startsWith('top') || placement.startsWith('bottom')) {
    return Math.max(viewportHeight - anchorRect.bottom, anchorRect.top) - gap;
  }
  // beside the anchor: -start hangs down from the anchor's top edge, -end stands on its bottom edge
  if (placement.endsWith('-start') || placement.endsWith('-end')) {
    return Math.max(viewportHeight - anchorRect.top, anchorRect.bottom);
  }
  return viewportHeight;
}

const toPx = (value: string): number => {
  const px = parseFloat(value);
  return Number.isFinite(px) ? px : 0;
};

function updateMenuScrollCap(popup: HTMLElement, anchorRect: DOMRect, placement: PopupPlacement, gap: number): void {
  if (!popup.hasAttribute('data-menu-dropdown')) return;
  const scrollBox = popup.firstElementChild;
  if (!scrollBox || !scrollBox.classList.contains('vane-popup-scroll')) return;

  // what the popup's box adds around its scroll box: padding and border, less the scroll box's own margins
  const popupStyle = getComputedStyle(popup);
  const scrollStyle = getComputedStyle(scrollBox);
  const chrome =
    toPx(popupStyle.paddingTop) + toPx(popupStyle.paddingBottom) +
    toPx(popupStyle.borderTopWidth) + toPx(popupStyle.borderBottomWidth) +
    toPx(scrollStyle.marginTop) + toPx(scrollStyle.marginBottom);

  // rounded down, so a capped menu is never a fraction of a pixel too tall for the side it flips to
  const cap = Math.floor(Math.max(0, getAvailableHeight(anchorRect, placement, gap) - chrome) * 100) / 100;
  const value = `${cap}px`;
  if (popup.style.getPropertyValue(SCROLL_CAP_PROPERTY) !== value) {
    popup.style.setProperty(SCROLL_CAP_PROPERTY, value);
  }
}

// Derive the popup's ACTUAL placement side from its rendered geometry. On the
// CSS-anchor path the browser can silently flip via position-try-fallbacks, so
// the requested placement is stale; comparing the rendered rects recovers the
// real side — which drives the arrow direction and the public data-placement
// (B1/B4). The alignment suffix (-start/-end) is preserved from the request.
function measurePlacement(
  anchorRect: DOMRect,
  popupRect: DOMRect,
  requested: PopupPlacement,
): PopupPlacement {
  const isBlockAxis = requested.startsWith('top') || requested.startsWith('bottom');
  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const anchorCenterY = anchorRect.top + anchorRect.height / 2;
  const popupCenterX = popupRect.left + popupRect.width / 2;
  const popupCenterY = popupRect.top + popupRect.height / 2;
  const side = isBlockAxis
    ? (popupCenterY < anchorCenterY ? 'top' : 'bottom')
    : (popupCenterX < anchorCenterX ? 'left' : 'right');
  // Re-derive the -start/-end suffix from geometry so it stays correct after an
  // inline flip (a requested -start can render -end near a viewport edge).
  let suffix = '';
  // a centred request that rendered off-centre took an edge-aligned fallback; the arrow must follow it
  const offCentre = isBlockAxis ? Math.abs(popupCenterX - anchorCenterX) > 1 : Math.abs(popupCenterY - anchorCenterY) > 1;
  if (requested.endsWith('-start') || requested.endsWith('-end') || offCentre) {
    const startD = isBlockAxis ? Math.abs(popupRect.left - anchorRect.left) : Math.abs(popupRect.top - anchorRect.top);
    const endD = isBlockAxis ? Math.abs(popupRect.right - anchorRect.right) : Math.abs(popupRect.bottom - anchorRect.bottom);
    suffix = startD <= endD ? '-start' : '-end';
  }
  return (side + suffix) as PopupPlacement;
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
// flip it falls back to edge-aligned areas, which keep it on screen beside the anchor like the JS path's clamp.
function getTryFallbacks(placement: PopupPlacement): string {
  if (placement === 'top') return 'flip-block, top span-right, top span-left, bottom span-right, bottom span-left';
  if (placement === 'bottom') return 'flip-block, bottom span-right, bottom span-left, top span-right, top span-left';
  return 'flip-block, flip-inline';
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
    const [positionStyles, setPositionStyles] = useState<React.CSSProperties>({});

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

    // only the portal path lacks server markup, so only it waits for hydration
    const hydrated = useHydrated();
    const effectiveOpen = open && !disabled && (!portal || hydrated);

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
    useIsomorphicLayoutEffect(() => {
      if (!mounted || !supportsAnchorPositioning() || !anchorRef.current) return;

      return addAnchorName(anchorRef.current, `--${anchorName}`);
    }, [mounted, anchorRef, anchorName]);

    // what the JS path last wrote, so a re-measure that finds nothing moved renders nothing
    const lastJsPositionRef = useRef<{ top: number; left: number; width?: number; placement: PopupPlacement } | null>(null);
    const updateJsPosition = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      if (!anchor || !popup) return;

      const anchorRect = anchor.getBoundingClientRect();
      const gap = arrow ? offset + getArrowReachPx(popup) : offset;
      // before the popup is measured: the cap changes how tall a long menu is
      updateMenuScrollCap(popup, anchorRect, placement, gap);
      const popupRect = popup.getBoundingClientRect();
      const pos = getJsPosition(anchorRect, popupRect, placement, gap);
      const width = matchWidth ? anchorRect.width : undefined;

      const last = lastJsPositionRef.current;
      if (last && last.top === pos.top && last.left === pos.left && last.width === width && last.placement === pos.resolvedPlacement) {
        return;
      }
      lastJsPositionRef.current = { top: pos.top, left: pos.left, width, placement: pos.resolvedPlacement };
      setPositionStyles({
        top: pos.top,
        left: pos.left,
        ...(width !== undefined ? { width } : undefined),
      });
      setResolvedPlacement(pos.resolvedPlacement);
    }, [anchorRef, placement, offset, matchWidth, arrow]);

    // CSS-anchor path: read the rendered geometry to recover the side the
    // browser actually placed the popup on (it may have flipped via
    // position-try after our styles were applied).
    const measureCssPlacement = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      if (!anchor || !popup) return;
      setResolvedPlacement(
        measurePlacement(anchor.getBoundingClientRect(), popup.getBoundingClientRect(), placement)
      );
    }, [anchorRef, placement]);

    // CSS-anchor path: the browser places the popup, but the room a long menu may take is still measured here
    const updateCssScrollCap = useCallback(() => {
      const anchor = anchorRef.current;
      const popup = popupRef.current;
      if (!anchor || !popup) return;
      const gap = arrow ? offset + getArrowReachPx(popup) : offset;
      updateMenuScrollCap(popup, anchor.getBoundingClientRect(), placement, gap);
    }, [anchorRef, placement, offset, arrow]);

    useIsomorphicLayoutEffect(() => {
      if (!effectiveOpen || !anchorRef.current) return;

      if (supportsAnchorPositioning()) {
        updateCssScrollCap();
        setPositionStyles(buildCssAnchorStyles(anchorName, placement, offset, matchWidth, arrow));
        setResolvedPlacement(placement); // optimistic; corrected post-layout by measureCssPlacement
      } else {
        // measure afresh on every open: the popup's own state may be from an earlier opening
        lastJsPositionRef.current = null;
        updateJsPosition();
      }
    }, [effectiveOpen, anchorRef, anchorName, placementKey, offset, matchWidth, arrow, updateJsPosition, updateCssScrollCap]);

    // JS fallback path: follow the anchor. Scroll and resize reposition at once. Layout can also
    // move or resize the anchor or the popup with neither (content above the anchor grows, the
    // popup's content changes), so a re-measure is also scheduled, at most once a frame, when the
    // anchor or the popup changes size, when the page's DOM changes, and once after the first
    // frame on open (fonts and a menu's scroll cap settle after the first layout).
    useEffect(() => {
      if (!effectiveOpen || supportsAnchorPositioning()) return;

      const handleReposition = () => updateJsPosition();
      let frame = 0;
      const scheduleReposition = () => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          updateJsPosition();
        });
      };

      window.addEventListener('scroll', handleReposition, true);
      window.addEventListener('resize', handleReposition);
      scheduleReposition();

      const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleReposition) : null;
      if (anchorRef.current) resizeObserver?.observe(anchorRef.current);
      if (popupRef.current) resizeObserver?.observe(popupRef.current);
      // a re-measure that finds nothing moved writes nothing, so the popup's own style updates end here
      const mutationObserver = new MutationObserver(scheduleReposition);
      mutationObserver.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });

      return () => {
        cancelAnimationFrame(frame);
        resizeObserver?.disconnect();
        mutationObserver.disconnect();
        window.removeEventListener('scroll', handleReposition, true);
        window.removeEventListener('resize', handleReposition);
      };
    }, [effectiveOpen, updateJsPosition, anchorRef]);

    // CSS-anchor path: correct data-placement (and thus the arrow) from the
    // browser's actual flip, after layout and on every reposition (B1/B4)
    useEffect(() => {
      if (!effectiveOpen || !supportsAnchorPositioning()) return;

      const handleReposition = () => {
        updateCssScrollCap();
        measureCssPlacement();
      };

      const raf = requestAnimationFrame(measureCssPlacement);
      window.addEventListener('scroll', handleReposition, true);
      window.addEventListener('resize', handleReposition);

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('scroll', handleReposition, true);
        window.removeEventListener('resize', handleReposition);
      };
    }, [effectiveOpen, measureCssPlacement, updateCssScrollCap]);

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
      return registerOverlay(popup, resolveParentOverlay());
    }, [effectiveOpen, anchorRef]);

    // The anchor is what this popup was opened from. Recorded for as long as the popup element
    // exists (not only while open), so a dialog opened from inside it (a menu item) can send
    // focus back to the anchor after the popup has closed.
    useIsomorphicLayoutEffect(() => {
      const popup = popupRef.current;
      if (popup) setOverlayOpener(popup, () => anchorRef.current);
    }, [mounted, keepMounted, portal, hydrated, anchorRef]);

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
    }, [hideWhenDetached, effectiveOpen, anchorRef]);

    if (!mounted && !keepMounted) return null;

    const isHidden = !mounted && keepMounted;

    const popupId = props.id || `popup-${anchorName}`;

    // a consumer style merges with the positioning style instead of replacing it; the position wins
    const style = {
      '--z-index': zIndex,
      ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
      ...props.style,
      ...positionStyles,
    } as React.CSSProperties;
    // `skeleton` makes the content a placeholder, not the popup: an inert popup could not take
    // focus, and the placeholder pulse replaced its open animation
    const busy = skeleton && (props as Record<string, unknown>)['aria-busy'] === undefined ? { 'aria-busy': true } : {};
    const mergedProps = { ...busy, ...props, style, id: popupId, role, ...(modal ? { 'aria-modal': true } : {}), ...anchorSelfProps(placement), ...(isDetached ? { pointerEventsNone: true } : {}) };

    // Composite-widget popups (Menu etc.) own their own focusable items, so the
    // scroll box must NOT be a tab stop (it would break the role's required
    // children). Plain-content popups make the scroll box keyboard-scrollable.
    const compositeRoles = ['menu', 'menubar', 'listbox', 'tree', 'treegrid', 'grid', 'tablist', 'radiogroup'];
    // a tooltip is never focusable itself: it describes its trigger
    const scrollTabIndex = role && (compositeRoles.includes(role) || role === 'tooltip') ? undefined : 0;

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
        {/* Inner scroll box so clamping never clips the arrow (on the outer, overflow-visible box); tabindex keeps it keyboard-scrollable. */}
        <div className="vane-popup-scroll" tabIndex={scrollTabIndex} {...(skeleton ? SKELETON_PLACEHOLDER_PROPS : undefined)}>{children}</div>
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
