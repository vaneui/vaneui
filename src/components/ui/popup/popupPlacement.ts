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

export const sameSpot = (a: Box, b: Box) => a.top === b.top && a.left === b.left;

/** The room a fixed popup has: the window without its scrollbars. */
const windowSize = (): Size => ({
  width: document.documentElement.clientWidth || window.innerWidth,
  height: document.documentElement.clientHeight || window.innerHeight,
});

const opensVertically = (placement: PopupPlacement) => placement.startsWith('top') || placement.startsWith('bottom');

/** The place of a popup in a browser without CSS anchor positioning (before Safari 26 and Firefox 147): the
 *  requested side, or the other one when only that has more room, kept inside the window and no taller than
 *  the room on its side (beside its anchor: than the window).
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
  const block = opensVertically(placement);
  const room = { top: anchor.top - gap, bottom: viewHeight - anchor.bottom - gap, left: anchor.left - gap, right: viewWidth - anchor.right - gap };
  const opposite = ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[side];
  const size = block ? popup.height : width;
  const chosen = size > room[side] && room[opposite] > room[side] ? opposite : side;
  const free = Math.max(room[chosen], 0);
  const extent = Math.min(size, free);
  const main = chosen === 'top' ? anchor.top - gap - extent
    : chosen === 'bottom' ? anchor.bottom + gap
    : chosen === 'left' ? anchor.left - gap - extent
    : anchor.right + gap;
  const [start, end, crossSize, limit] = block ? [anchor.left, anchor.right, width, viewWidth] : [anchor.top, anchor.bottom, popup.height, viewHeight];
  const crossAligned = align === 'start' ? start : align === 'end' ? end - crossSize : (start + end - crossSize) / 2;
  const cross = Math.max(0, Math.min(crossAligned, limit - crossSize));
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
  const isBlockAxis = opensVertically(requested);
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
 *  on it. A centred one is pushed along its anchor as far as that keeps it in the room; with `pushed` any may
 *  have been, also over its anchor. */
function isInPlace(anchor: Axes<Span>, popup: Axes<Span>, rooms: Axes<Span[]>, placement: PopupPlacement, gaps: number[], pushed: boolean): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  return (['x', 'y'] as const).every((axis) => {
    const [from, to] = anchor[axis];
    const [start, end] = popup[axis];
    const size = end - start;
    const isAt = (place: number, mayBePushed: boolean) => rooms[axis].some(([roomStart, roomEnd]) => {
      // the room reaches out to an anchor that is partly outside
      const kept = Math.max(Math.min(from, roomStart), Math.min(place, Math.max(to, roomEnd) - size));
      return near(start, kept) && (mayBePushed || near(place, kept));
    });
    if ((axis === 'y') === opensVertically(placement)) return gaps.some(gap => isAt(from - gap - size, pushed) || isAt(to + gap, pushed));
    return isAt(from, pushed) || isAt(to - size, pushed) || (!placement.includes('-') && isAt((from + to - size) / 2, true));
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
  if (isInPlace(anchor, popup, { x: [[0, width]], y: [[0, height]] }, placement, [gap], false)) return false;
  const movedBack: Axes<Span> = {
    x: [popup.x[0] + scrollX, popup.x[1] + scrollX],
    y: [popup.y[0] + scrollY, popup.y[1] + scrollY],
  };
  const { scrollWidth, scrollHeight } = document.documentElement;
  const rooms: Axes<Span[]> = {
    x: [[0, width], [scrollX, scrollX + width], [0, scrollWidth], [width - scrollWidth, width]],
    y: [[0, height], [scrollY, scrollY + height], [0, scrollHeight]],
  };
  return isInPlace(anchor, movedBack, rooms, placement, [gap, 0], true);
}
