// Where a popup belongs beside its anchor: the place the script gives it in a browser without CSS anchor
// positioning, the side the browser put it on, and whether the browser put it in the wrong place.

export type PopupPlacement =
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

export type Size = { width: number; height: number };
export type Box = Size & { top: number; right: number; bottom: number; left: number };

/** The room a fixed popup has: the window without its scrollbars. */
const windowSize = (): Size => ({
  width: document.documentElement.clientWidth || window.innerWidth,
  height: document.documentElement.clientHeight || window.innerHeight,
});

/** All that decides where a popup goes and how tall it is: its anchor's box, the window (a phone's browser bars
 *  change only `innerHeight`), the height of its content and its max-height. */
export function readSurroundings(anchor: HTMLElement, popup: HTMLElement, scrollBox: HTMLElement) {
  const { top, left, width, height } = anchor.getBoundingClientRect();
  const { width: viewWidth, height: viewHeight } = windowSize();
  const [{ innerHeight }, { scrollHeight }, { maxHeight }] = [window, scrollBox, getComputedStyle(popup)];
  return { top, left, width, height, viewWidth, viewHeight, innerHeight, scrollHeight, maxHeight };
}

/** The axis a popup opens on, away from its anchor. */
const axisOf = (placement: PopupPlacement) => (/^(top|bottom)/.test(placement) ? 'y' : 'x');

/** The place of a popup in a browser without CSS anchor positioning (before Safari 26 and Firefox 147): the
 *  requested side, or the other one when only that has room for it (above or below its anchor: more room), kept
 *  inside the window, over its anchor when neither side beside it has room, and no taller than the room on its
 *  side (beside its anchor: than the window).
 *  `popup`: the size it has with no limit but its own, and `ownLimit` that limit, a computed max-height. */
export function placeWithoutAnchor(
  anchor: Box,
  popup: Size,
  ownLimit: string,
  placement: PopupPlacement,
  gap: number,
  matchWidth: boolean,
): { style: React.CSSProperties; placement: PopupPlacement } {
  const [side, align] = placement.split('-') as ['top' | 'bottom' | 'left' | 'right', string | undefined];
  const { width: viewWidth, height: viewHeight } = windowSize();
  const width = matchWidth ? anchor.width : popup.width;
  const block = axisOf(placement) === 'y';
  const room = { top: anchor.top - gap, bottom: viewHeight - anchor.bottom - gap, left: anchor.left - gap, right: viewWidth - anchor.right - gap };
  const opposite = ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
  const hasRoomOpposite = block ? room[opposite] > room[side] : room[opposite] >= width;
  const chosen = (block ? popup.height : width) > room[side] && hasRoomOpposite ? opposite : side;
  const free = Math.max(room[chosen], 0);
  const inWindow = (place: number, size: number, limit: number) => Math.max(0, Math.min(place, limit - size));
  const main = chosen === 'top' ? anchor.top - gap - Math.min(popup.height, free)
    : chosen === 'bottom' ? anchor.bottom + gap
    : inWindow(chosen === 'left' ? anchor.left - gap - width : anchor.right + gap, width, viewWidth);
  const [start, end, crossSize, limit] = block ? [anchor.left, anchor.right, width, viewWidth] : [anchor.top, anchor.bottom, popup.height, viewHeight];
  const crossAligned = align === 'start' ? start : align === 'end' ? end - crossSize : (start + end - crossSize) / 2;
  const cross = inWindow(crossAligned, crossSize, limit);
  // the smaller of its own limit and the room; a limit without a number in it (`none`) is none
  const maxHeight = /\d/.test(ownLimit) ? `min(${ownLimit}, ${free}px)` : free;
  return {
    style: {
      ...(block ? { top: main, left: cross, maxHeight } : { top: cross, left: main }),
      ...(!block && popup.height > viewHeight ? { maxHeight: viewHeight } : undefined),
      ...(matchWidth ? { width } : undefined),
    },
    placement: (align ? `${chosen}-${align}` : chosen) as PopupPlacement,
  };
}

// Derive the popup's ACTUAL placement side from its rendered geometry. On the
// CSS-anchor path the browser can silently flip via position-try-fallbacks, so
// the requested placement is stale; comparing the rendered rects recovers the
// real side — which drives the arrow direction and the public data-placement
// (B1/B4). The alignment suffix (-start/-end) is preserved from the request.
export function measurePlacement(anchorRect: Box, popupRect: Box, requested: PopupPlacement): PopupPlacement {
  const isBlockAxis = axisOf(requested) === 'y';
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

/** What a box takes up on one axis, from its start to its end. */
type Span = [start: number, end: number];
/** The spans of a box, or of the rooms a popup may have been given: across and down. */
type Axes<T> = { x: T; y: T };

const spansOf = (box: Box): Axes<Span> => ({ x: [box.left, box.right], y: [box.top, box.bottom] });

/** Whether `popup` is where the browser puts it for `anchor` in one of `rooms`: one of `gaps` away from it on
 *  one side, and on the other axis edge on edge with it or, for a placement without `-start` or `-end`, centred
 *  on it. A centred one is pushed along its anchor as far as that keeps it in the room; `mayBePushed` tells
 *  whether any may have been, over its anchor or along it from one of its edges. */
function isInPlace(anchor: Axes<Span>, popup: Axes<Span>, rooms: Axes<Span[]>, placement: PopupPlacement, gaps: number[], mayBePushed: (from?: 'start' | 'end') => boolean): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  return (['x', 'y'] as const).every((axis) => {
    const [from, to] = anchor[axis];
    const [start, end] = popup[axis];
    const size = end - start;
    const isAt = (place: number, pushed: boolean) => rooms[axis].some(([roomStart, roomEnd]) => {
      // the room reaches out to an anchor that is partly outside
      const kept = Math.max(Math.min(from, roomStart), Math.min(place, Math.max(to, roomEnd) - size));
      return near(start, kept) && (pushed || near(place, kept));
    });
    if (axis === axisOf(placement)) return gaps.some(gap => isAt(from - gap - size, mayBePushed()) || isAt(to + gap, mayBePushed()));
    return isAt(from, mayBePushed('start')) || isAt(to - size, mayBePushed('end')) || (!placement.includes('-') && isAt((from + to - size) / 2, true));
  });
}

// WebKit (seen in 26.4) places an anchored fixed element one page-scroll offset away from its anchor
// when the anchor sits inside another fixed box (a trigger in a Modal or a fixed header, an item of a
// menu): the popup is not in its place, but would be if moved back by the scroll offset. The room WebKit
// keeps it in is, on each axis, the window, the window moved by the scroll offset or the whole page (a
// right-to-left page reaches to the left of the window), and a capped option that turned to the left has
// no gap. Such a popup is placed by script instead. Engines that place it right never match, and neither
// does a page at scroll 0.
export function shiftedByPageScroll(anchorBox: Box, popupBox: Box, placement: PopupPlacement, gap: number): boolean {
  const { scrollX, scrollY } = window;
  if (!scrollX && !scrollY) return false;
  const anchor = spansOf(anchorBox);
  const popup = spansOf(popupBox);
  const { width, height } = windowSize();
  // A popup with room on neither side of its anchor is pushed into the window, over the anchor, and along it only
  // from the edge that was asked for.
  const axis = axisOf(placement);
  const depth = popup[axis][1] - popup[axis][0] + gap;
  const fits = depth <= anchor[axis][0] || depth <= (axis === 'x' ? width : height) - anchor[axis][1];
  if (isInPlace(anchor, popup, { x: [[0, width]], y: [[0, height]] }, placement, [gap], edge => !fits && (!edge || placement.endsWith(edge)))) return false;
  const movedBack: Axes<Span> = {
    x: [popup.x[0] + scrollX, popup.x[1] + scrollX],
    y: [popup.y[0] + scrollY, popup.y[1] + scrollY],
  };
  const { scrollWidth, scrollHeight } = document.documentElement;
  const rooms: Axes<Span[]> = {
    x: [[0, width], [scrollX, scrollX + width], [0, scrollWidth], [width - scrollWidth, width]],
    y: [[0, height], [scrollY, scrollY + height], [0, scrollHeight]],
  };
  return isInPlace(anchor, movedBack, rooms, placement, [gap, 0], () => true);
}
