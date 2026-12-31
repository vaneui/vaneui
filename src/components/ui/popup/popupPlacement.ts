// Where a popup belongs beside its anchor, how it is held there, and whether the browser misplaced it.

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

/** Where a popup of this size belongs and the height it has there, as browsers with anchor positioning choose it. */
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

/** The width there is in the window at this edge or side; the whole window for a centred one above or below. */
export function widthAt(anchor: Box, placement: PopupPlacement, gap: number): number {
  const [side, edge] = partsOf(placement);
  const { width } = windowSize();
  if (side === 'left') return anchor.left - gap;
  if (side === 'right') return width - anchor.right - gap;
  return edge === 'start' ? width - anchor.left : edge === 'end' ? anchor.right : width;
}

/** The width of a popup with `wFull`: all there is, within its min-width (`least`) and max-width (`most`). */
export function fullWidth(anchor: Box, requested: PopupPlacement, gap: number, least: number, most: number): number {
  const [side, edge] = partsOf(requested);
  const vertical = axisOf(requested) === 'y';
  const other = (edge && vertical ? `${side}-${OPPOSITE[edge]}` : vertical ? side : OPPOSITE[side]) as PopupPlacement;
  const [here, there] = [requested, other].map(at => Math.max(widthAt(anchor, at, gap), vertical ? anchor.width : 0));
  const needed = vertical || !gap ? least : most;
  return Math.max(least, Math.min(here < needed && needed <= there ? there : here, most));
}

/** How much of `reach` a popup gets: beside its anchor no more than the roomier side has, or it lies over it. */
export function reachNow(anchor: Box, requested: PopupPlacement, gap: number, reach: number): number {
  return axisOf(requested) === 'y' ? reach : Math.min(reach, Math.max(widthAt(anchor, 'left', gap), widthAt(anchor, 'right', gap)));
}

/** The insets that tie a popup to its anchor's edges, so the browser moves the two together. */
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

/** The place on the screen of a popup at `box`. A margin holds its edge, as Safari before 26 needs. */
export function placeOnScreen({ top, left, right }: Box, placement: PopupPlacement, reach: number): React.CSSProperties {
  if (axisOf(placement) === 'y') return { top, left };
  const { width } = windowSize();
  return placement.startsWith('left')
    ? { top, left: right - reach, right: width - right, marginLeft: 'auto' }
    : { top, left, right: width - left - reach, marginRight: 'auto' };
}

// The side the popup is really on: the browser can flip it without telling. The arrow and data-placement use it.
export function measurePlacement(anchorRect: Box, popupRect: Box, requested: PopupPlacement, shown = spansOf(anchorRect)): PopupPlacement {
  const isBlockAxis = axisOf(requested) === 'y';
  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const anchorCenterY = anchorRect.top + anchorRect.height / 2;
  const popupCenterX = popupRect.left + popupRect.width / 2;
  const popupCenterY = popupRect.top + popupRect.height / 2;
  const side = isBlockAxis
    ? (popupCenterY < anchorCenterY ? 'top' : 'bottom')
    : (popupCenterX < anchorCenterX ? 'left' : 'right');
  // -start or -end from the boxes too, since a flip near a window edge changes it.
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

/** Whether `popup` is where a browser puts it: a gap away on one axis, and level or centred on the other. */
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

// With room on neither side it is pushed over its anchor. Above or below it always has room.
function pushesOf(anchor: Axes<Span>, popup: Axes<Span>, placement: PopupPlacement, gap: number) {
  const depth = popup.x[1] - popup.x[0] + gap;
  const mayBePushed = axisOf(placement) === 'x' && depth > anchor.x[0] && depth > windowSize().width - anchor.x[1];
  return (edge?: Edge) => mayBePushed && (!edge || placement.endsWith(edge));
}

// WebKit is off by the page scroll when the anchor is in a fixed box; such a popup is placed by script.
export function shiftedByPageScroll(anchorBox: Box, popupBox: Box, placement: PopupPlacement, gap: number): boolean {
  const { scrollX, scrollY } = window;
  if (!scrollX && !scrollY) return false;
  const anchor = spansOf(anchorBox);
  const popup = spansOf(popupBox);
  const { width, height } = windowSize();
  if (isInPlace(anchor, popup, { x: [[0, width]], y: [[0, height]] }, placement, [gap], pushesOf(anchor, popup, placement, gap))) return false;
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

/** Whether the browser left a popup beside its anchor where the window cuts it off, or off by the page scroll. */
export function isMisplaced(anchorBox: Box, popupBox: Box, placement: PopupPlacement, gap: number): boolean {
  const { scrollX, scrollY } = window;
  const { width, height } = windowSize();
  // (a phone that hides its address bar has room for it under `height`)
  const lowest = Math.max(height, window.innerHeight);
  const [anchor, popup] = [spansOf(anchorBox), spansOf(popupBox)];
  const isInView = anchor.x[1] > 0 && anchor.x[0] < width && anchor.y[1] > 0 && anchor.y[0] < lowest;
  const fits = popupBox.width <= width && popupBox.height <= lowest;
  const mayBePushed = pushesOf(anchor, popup, placement, gap);
  if (!isInView || !fits || isInPlace(anchor, popup, { x: [[0, width]], y: [[0, height], [0, lowest]] }, placement, [gap], mayBePushed)) return false;

  // The browser flips one that is level with its anchor, but pushes one centred on the left or right over it.
  const isCentred = placement === 'left' || placement === 'right';
  const isAsPlaced = (at: Axes<Span>, rooms: Axes<Span[]>) => isInPlace(anchor, at, rooms, placement, [gap], edge => edge ? placement.endsWith(edge) : isCentred || mayBePushed());
  const isCut = popup.x[0] < -1 || popup.x[1] > width + 1 || popup.y[0] < -1 || popup.y[1] > lowest + 1;
  // Chromium and WebKit push one that has no room beside its anchor into the page, not into the window.
  const page: Span[] = [[0, width], [-scrollX, width - scrollX]];
  if (isCut && isAsPlaced(popup, { x: axisOf(placement) === 'x' ? page : [popup.x], y: [popup.y] })) return true;
  // WebKit takes an anchor in a box that was fixed for one that is further on by the page scroll.
  const movedBack: Axes<Span> = {
    x: [popup.x[0] - scrollX, popup.x[1] - scrollX],
    y: [popup.y[0] - scrollY, popup.y[1] - scrollY],
  };
  const anywhere: Span = [-Infinity, Infinity];
  return (scrollX !== 0 || scrollY !== 0) && isAsPlaced(movedBack, { x: [anywhere, [-scrollX, width - scrollX]], y: [anywhere, [-scrollY, height - scrollY]] });
}
