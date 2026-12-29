// Where a popup belongs beside its anchor, how it is tied to the anchor there and how wide it may be, the side the
// browser put it on, and whether the browser put it in the wrong place.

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

type Side = 'top' | 'right' | 'bottom' | 'left';
type Edge = 'start' | 'end';
/** What a box takes up on one axis, from its start to its end. */
type Span = [start: number, end: number];

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left', start: 'end', end: 'start' } as const;

/** The room a fixed popup has: the window without its scrollbars. */
export const windowSize = (): Size => ({
  width: document.documentElement.clientWidth || window.innerWidth,
  height: document.documentElement.clientHeight || window.innerHeight,
});

/** The axis a popup opens on, away from its anchor. */
const axisOf = (placement: PopupPlacement) => (/^(top|bottom)/.test(placement) ? 'y' : 'x');

const partsOf = (placement: PopupPlacement) => placement.split('-') as [Side, Edge | undefined];

/** Keeps `place`, the start of something of this size, in a room. */
const keptIn = ([start, end]: Span, place: number, size: number) => Math.max(start, Math.min(place, end - size));

/** Where a popup of this size belongs, the side and the edge it then has, and the height there is for it, as the
 *  browsers with anchor positioning choose them. It goes on the side that was asked for, and level with the edge of
 *  its anchor that was asked for, or on the other one when only that has room for it. A popup too tall for both
 *  goes where there is more room and scrolls there. One too wide for both sides of its anchor is pushed into the
 *  window, over its anchor. It is inside the window while any of its anchor is (browsers let it run off with an anchor
 *  that the edge of the window cuts), and reaches out to the near edge of an anchor that is outside. `placement`
 *  is what it is tied by, and `name` what it is called there: one that was pushed is no longer at that edge, or in the
 *  middle, of its anchor. */
export function placeBeside(anchor: Box, { width, height }: Size, requested: PopupPlacement, gap: number): { box: Box; placement: PopupPlacement; name: PopupPlacement; room: number } {
  const [side, align] = partsOf(requested);
  const view = windowSize();
  const { x, y } = spansOf(anchor);
  const vertical = axisOf(requested) === 'y';
  const beside = { top: anchor.top - gap, bottom: view.height - anchor.bottom - gap, left: anchor.left - gap, right: view.width - anchor.right - gap };
  // the part of its anchor in the window
  const within = ([from, to]: Span, end: number): Span => [Math.max(0, Math.min(from, end)), Math.max(0, Math.min(to, end))];
  const shown = { x: within(x, view.width), y: within(y, view.height) };
  const along = vertical ? { start: view.width - shown.x[0], end: shown.x[1] } : { start: view.height - shown.y[0], end: shown.y[1] };
  // (one that fills its room may measure a hair more: browsers round to parts of a pixel)
  const fits = (size: number, room: number) => size < room + 0.5;
  const choose = <K extends Side | Edge>(rooms: Record<K, number>, first: K, other: K, size: number, shrinks: boolean) =>
    (!fits(size, rooms[first]) && (shrinks ? rooms[other] > rooms[first] : fits(size, rooms[other])) ? other : first);
  const on = choose(beside, side, OPPOSITE[side], vertical ? height : width, vertical);
  const hasRoom = vertical || fits(width, beside[on]);
  const edge = align && hasRoom ? choose(along, align, OPPOSITE[align], vertical ? width : height, !vertical) : align;
  const room = Math.max(0, vertical ? beside[on] : edge && hasRoom ? along[edge] : view.height);
  const tall = Math.min(height, room);
  const level = ([from, to]: Span, size: number) => (edge === 'start' ? from : edge === 'end' ? to - size : (from + to - size) / 2);
  // the window, and on to the near edge of an anchor outside it
  const outTo = ([from, to]: Span, end: number): Span => [Math.min(0, to), Math.max(end, from)];
  const top = on === 'top' ? anchor.top - gap - tall : on === 'bottom' ? anchor.bottom + gap : keptIn(outTo(y, view.height), level(y, tall), tall);
  const left = keptIn(outTo(x, view.width), on === 'left' ? anchor.left - gap - width : on === 'right' ? anchor.right + gap : level(x, width), width);
  const box = { top, left, width, height: tall, right: left + width, bottom: top + tall };
  return {
    box,
    placement: (edge ? `${on}-${edge}` : on) as PopupPlacement,
    name: measurePlacement(anchor, box, requested, shown),
    room,
  };
}

/** The width there is in the window for a popup at this edge, or on this side, of its anchor: all of the window for one
 *  centred above or below it. */
export function widthAt(anchor: Box, placement: PopupPlacement, gap: number): number {
  const [side, edge] = partsOf(placement);
  const { width } = windowSize();
  if (side === 'left') return anchor.left - gap;
  if (side === 'right') return width - anchor.right - gap;
  return edge === 'start' ? width - anchor.left : edge === 'end' ? anchor.right : width;
}

/** The width of a popup that takes all there is (`wFull`), from its min-width (`least`) to its max-width (`most`), as
 *  the browsers give it: what there is at the edge or on the side that was asked for, and above or below its anchor no
 *  less than the width of that. It goes to the other edge or side when its min-width fits only there. On the left or
 *  right with a gap its max-width has to: all the width there is and the gap would be too much. */
export function fullWidth(anchor: Box, requested: PopupPlacement, gap: number, least: number, most: number): number {
  const [side, edge] = partsOf(requested);
  const vertical = axisOf(requested) === 'y';
  const other = (edge && vertical ? `${side}-${OPPOSITE[edge]}` : vertical ? side : OPPOSITE[side]) as PopupPlacement;
  const [here, there] = [requested, other].map(at => Math.max(widthAt(anchor, at, gap), vertical ? anchor.width : 0));
  const needed = vertical || !gap ? least : most;
  return Math.max(least, Math.min(here < needed && needed <= there ? there : here, most));
}

/** How much of its `reach` a popup is given where its anchor is now: all of it above or below the anchor, and on the
 *  left or right no more than the side with more room has, or it would lie over its anchor. */
export function reachNow(anchor: Box, requested: PopupPlacement, gap: number, reach: number): number {
  return axisOf(requested) === 'y' ? reach : Math.min(reach, Math.max(widthAt(anchor, 'left', gap), widthAt(anchor, 'right', gap)));
}

/** The insets that hold a popup at `box` by the edges of its anchor it sits beside and is level with, so that it
 *  goes where they go: the browser moves it with its anchor, whatever moved that. It may be `reach` px wide there:
 *  the inset on its far side counts from the same edge of the anchor. Without that inset its width is limited by the
 *  room up to the edge of the window, which browsers count from where the anchor was before anything scrolled
 *  (Firefox) or when the popup opened (Chromium). */
export function tieTo(anchor: Box, box: Box, placement: PopupPlacement, reach: number): React.CSSProperties {
  const [side, edge] = partsOf(placement);
  const tie = (mine: Side, its: Side | 'center') => {
    const at = its !== 'center' ? anchor[its] : mine === 'top' ? (anchor.top + anchor.bottom) / 2 : (anchor.left + anchor.right) / 2;
    const distance = mine === 'top' || mine === 'left' ? box[mine] - at : at - box[mine];
    const inset = (px: number) => `calc(anchor(${its}) + ${+px.toFixed(3)}px)`;
    return {
      [mine]: inset(distance),
      // (`unsafe`: without it Firefox moves the popup by as much as its anchor was scrolled)
      ...(mine === 'left' || mine === 'right' ? { [OPPOSITE[mine]]: inset(-distance - reach), justifySelf: `unsafe ${mine}` } : undefined),
    };
  };
  const [start, end] = axisOf(placement) === 'y' ? ['left', 'right'] as const : ['top', 'bottom'] as const;
  return {
    top: 'auto', right: 'auto', bottom: 'auto', left: 'auto',
    ...tie(OPPOSITE[side], side),
    ...(edge === 'end' ? tie(end, end) : tie(start, edge ? start : 'center')),
  };
}

/** The place on the screen of a popup at `box`. On the left or right of its anchor it keeps its edge beside that and may
 *  be `reach` px wide from there, as in `tieTo`. (A margin keeps it at that edge: Safari before 26 does not read
 *  `justify-self` here. Safari 18.3 and older take its width from the whole window, not from between the insets, so
 *  there a long text can still cover the anchor.) */
export function placeOnScreen({ top, left, right }: Box, placement: PopupPlacement, reach: number): React.CSSProperties {
  if (axisOf(placement) === 'y') return { top, left };
  const { width } = windowSize();
  return placement.startsWith('left')
    ? { top, left: right - reach, right: width - right, marginLeft: 'auto' }
    : { top, left, right: width - left - reach, marginRight: 'auto' };
}

// Derive the popup's ACTUAL placement side from its rendered geometry. On the
// CSS-anchor path the browser can silently flip via position-try-fallbacks, so
// the requested placement is stale; comparing the rendered rects recovers the
// real side — which drives the arrow direction and the public data-placement
// (B1/B4). It also names a popup that the script pushed into the window, by the
// nearer edge of the part of its anchor that is `shown` there.
export function measurePlacement(anchorRect: Box, popupRect: Box, requested: PopupPlacement, shown = spansOf(anchorRect)): PopupPlacement {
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
    const startD = isBlockAxis ? Math.abs(popupRect.left - shown.x[0]) : Math.abs(popupRect.top - shown.y[0]);
    const endD = isBlockAxis ? Math.abs(popupRect.right - shown.x[1]) : Math.abs(popupRect.bottom - shown.y[1]);
    suffix = startD <= endD ? '-start' : '-end';
  }
  return (side + suffix) as PopupPlacement;
}

/** The spans of a box, or of the rooms a popup may have been given: across and down. */
type Axes<T> = { x: T; y: T };

const spansOf = (box: Box): Axes<Span> => ({ x: [box.left, box.right], y: [box.top, box.bottom] });

/** Whether `popup` is where the browser puts it for `anchor` in one of `rooms`: one of `gaps` away from it on
 *  one side, and on the other axis edge on edge with it or, for a placement without `-start` or `-end`, centred
 *  on it. A centred one is pushed along its anchor as far as that keeps it in the room; `mayBePushed` tells
 *  whether any may have been, over its anchor or along it from one of its edges. The room reaches out to an anchor
 *  that is partly or all outside it: browsers let a popup run off with its anchor. */
function isInPlace(anchor: Axes<Span>, popup: Axes<Span>, rooms: Axes<Span[]>, placement: PopupPlacement, gaps: number[], mayBePushed: (from?: 'start' | 'end') => boolean): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  return (['x', 'y'] as const).every((axis) => {
    const [from, to] = anchor[axis];
    const [start, end] = popup[axis];
    const size = end - start;
    const isAt = (place: number, pushed: boolean) => rooms[axis].some(([roomStart, roomEnd]) => {
      const kept = keptIn([Math.min(from, roomStart), Math.max(to, roomEnd)], place, size);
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
// does a page at scroll 0. (A popup too tall for the room beside its anchor is never left to the browser.)
export function shiftedByPageScroll(anchorBox: Box, popupBox: Box, placement: PopupPlacement, gap: number): boolean {
  const { scrollX, scrollY } = window;
  if (!scrollX && !scrollY) return false;
  const anchor = spansOf(anchorBox);
  const popup = spansOf(popupBox);
  const { width, height } = windowSize();
  // One on the left or right of its anchor that has room on neither side is pushed into the window, over the
  // anchor, and along it only from the edge that was asked for. Above or below its anchor a popup always has room.
  const depth = popup.x[1] - popup.x[0] + gap;
  const mayBePushed = axisOf(placement) === 'x' && depth > anchor.x[0] && depth > width - anchor.x[1];
  if (isInPlace(anchor, popup, { x: [[0, width]], y: [[0, height]] }, placement, [gap], edge => mayBePushed && (!edge || placement.endsWith(edge)))) return false;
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
