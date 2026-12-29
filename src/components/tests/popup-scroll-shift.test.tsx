import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, fireEvent, act, screen, cleanup } from '@testing-library/react';

import { Popup, Menu, MenuItem, Button, Text, ThemeProvider, defaultTheme, type PopupProps } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';
import { drawnLeft } from './utils/drawnLeft';

// Two cases where the page scroll must not move a popup or the page:
// - WebKit places an anchored fixed popup one page-scroll offset away from its anchor when the
//   anchor sits inside another fixed box (a trigger in a Modal). Popup notices the shift after
//   layout and places itself by script from then on.
// - Focus that dropped to the body when a popup closed goes back to the trigger without scrolling.
// jsdom has no CSS.supports, so the anchor path is switched on for this whole file (the check is made
// once and remembered), and no layout, so the boxes are given.

const originalCSS = (globalThis as { CSS?: unknown }).CSS;
(globalThis as { CSS?: unknown }).CSS = { supports: () => true };
afterAll(() => {
  (globalThis as { CSS?: unknown }).CSS = originalCSS;
});

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

type Box = { top: number; left: number; width: number; height: number };
const rect = ({ top, left, width, height }: Box) =>
  ({ top, left, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;

let boxes: Record<string, Box> = {};
let rectSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;
const setScroll = (x: number, y: number) => {
  Object.defineProperty(window, 'scrollX', { value: x, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
};

/** The next frames are drawn: the popup may be looked at in the event itself or in a frame after it. */
const settle = () => act(() => { jest.advanceTimersByTime(50); });
/** The browser tells the page that it scrolled. */
const scrollWindow = () => {
  act(() => { fireEvent.scroll(window); });
  settle();
};
/** The page scrolls to each of these offsets, and two frames are drawn at each: a popup is looked at in the
 *  first or the second. One taken for shifted is placed by script until it closes, so one look at the end is
 *  enough. In one act: React has nothing to do while a popup stays with the browser. */
const scrollThrough = (offsets: (readonly [number, number])[]) => act(() => {
  for (const [x, y] of offsets) {
    setScroll(x, y);
    window.dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(34);
  }
});
/** From `from` up to `to`, one offset in each 5px: two places are taken for each other within 2px. */
const upTo = (to: number, from = 5, step = 5) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  boxes = {};
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const box = boxes[this.getAttribute('data-testid') ?? ''];
    return box ? rect(box) : rect({ top: 0, left: 0, width: 0, height: 0 });
  });
});

afterEach(() => {
  rectSpy.mockRestore();
  // React warns there about an update in the wrong place (flushSync in an effect, a missing act)
  const logged = errorSpy.mock.calls.map(([message]) => String(message));
  errorSpy.mockRestore();
  setScroll(0, 0);
  jest.useRealTimers();
  expect(logged).toEqual([]);
});

function Anchored({ place = { placeBottomStart: true } }: { place?: Partial<PopupProps> }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} data-testid="anchor">Filters</button>
      <Popup anchorRef={anchorRef} open {...place} noAnimation aria-label="Filters" data-testid="popup">
        <Text>Saved filters</Text>
      </Popup>
    </>
  );
}

const anchorBox = { top: 370, left: 100, width: 80, height: 32 };
// 4px (the default offset) under the anchor
const placedBox = { top: 406, left: 100, width: 200, height: 120 };

describe('Popup: a browser that shifts the popup by the page scroll', () => {
  it('should place the popup by script when it lands one scroll offset away from its anchor', () => {
    setScroll(0, 1000);
    boxes = { anchor: anchorBox, popup: { ...placedBox, top: placedBox.top - 1000 } };
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    // the browser was asked to place it: the anchor has the name a popup on the CSS path is tied to
    expect(screen.getByTestId('anchor').style.getPropertyValue('anchor-name')).not.toBe('');

    settle();

    expect(popup.style.getPropertyValue('position-area')).toBe('');
    expect(popup.style.getPropertyValue('position-anchor')).toBe('');
    expect(popup.style.top).toBe('406px');
    expect(popup.style.left).toBe('100px');
  });

  it('should keep the CSS anchor path when the popup sits beside its anchor on a scrolled page', () => {
    setScroll(0, 1000);
    boxes = { anchor: anchorBox, popup: placedBox };
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');

    settle();
    scrollWindow();

    expect(popup.style.getPropertyValue('position-area')).not.toBe('');
    expect(popup.style.top).toBe('');
  });

  it('should keep the CSS anchor path on a page at scroll 0', () => {
    boxes = { anchor: anchorBox, popup: { ...placedBox, top: -500 } };
    render(wrap(<Anchored />));
    settle();
    expect(screen.getByTestId('popup').style.getPropertyValue('position-area')).not.toBe('');
  });

  it('should check again on scroll, where the shift shows up', () => {
    boxes = { anchor: anchorBox, popup: placedBox };
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    settle();
    expect(popup.style.getPropertyValue('position-area')).not.toBe('');

    setScroll(0, 600);
    boxes.popup = { ...placedBox, top: placedBox.top - 600 };
    scrollWindow();

    expect(popup.style.getPropertyValue('position-area')).toBe('');
    expect(popup.style.top).toBe('406px');
  });
});

// The shift shows along the axis the page scrolled on. For a popup beside its anchor on a page scrolled
// down (every submenu), and for one under or over its anchor on a page scrolled sideways, that is not
// the axis its gap to the anchor is on: the gap stays right, and the popup sat 300px over its item.
describe('Popup: a page scrolled along the other axis than the popup opens on', () => {
  const SCREEN = { width: 1024, height: 768 };
  const middle = { top: 370, left: 500, width: 80, height: 32 };
  const size = { width: 200, height: 120 };
  type Case = [name: string, place: Partial<PopupProps>, anchor: Box, placed: Box];

  // where a browser that places it right puts a popup of 200 by 120px, 4px from its anchor
  const ALIGNED: Case[] = [
    ['right, start', { placeRightStart: true }, middle, { ...size, left: 584, top: 370 }],
    ['right, centred', { placeRight: true }, middle, { ...size, left: 584, top: 326 }],
    ['right, end', { placeRightEnd: true }, middle, { ...size, left: 584, top: 282 }],
    ['left, start', { placeLeftStart: true }, middle, { ...size, left: 296, top: 370 }],
    ['left, centred', { placeLeft: true }, middle, { ...size, left: 296, top: 326 }],
    ['left, end', { placeLeftEnd: true }, middle, { ...size, left: 296, top: 282 }],
    ['under, start', { placeBottomStart: true }, middle, { ...size, left: 500, top: 406 }],
    ['under, centred', { placeBottom: true }, middle, { ...size, left: 440, top: 406 }],
    ['under, end', { placeBottomEnd: true }, middle, { ...size, left: 380, top: 406 }],
    ['over, start', { placeTopStart: true }, middle, { ...size, left: 500, top: 246 }],
    ['over, centred', { placeTop: true }, middle, { ...size, left: 440, top: 246 }],
    ['over, end', { placeTopEnd: true }, middle, { ...size, left: 380, top: 246 }],
    ['right, start, flipped to the left', { placeRightStart: true }, { ...middle, left: 900 }, { ...size, left: 696, top: 370 }],
    ['under, start, flipped over its anchor', { placeBottomStart: true }, { ...middle, top: 720 }, { ...size, left: 500, top: 596 }],
  ];
  // the same where the screen has no room for the alignment asked for, or for the whole popup
  const AT_AN_EDGE: Case[] = [
    ['right, start, flipped up at the bottom', { placeRightStart: true }, { ...middle, top: 720 }, { ...size, left: 584, top: 632 }],
    ['right, end, flipped down at the top', { placeRightEnd: true }, { ...middle, top: 8 }, { ...size, left: 584, top: 8 }],
    ['right, centred, kept on the screen at the top', { placeRight: true }, { ...middle, top: 8 }, { ...size, left: 584, top: 0 }],
    ['right, centred, kept on the screen at the bottom', { placeRight: true }, { ...middle, top: 720 }, { ...size, left: 584, top: 648 }],
    ['under, start, flipped to the end edge', { placeBottomStart: true }, { ...middle, left: 920 }, { ...size, left: 800, top: 406 }],
    ['right, start, as tall as the room under the anchor edge', { placeRightStart: true }, { ...middle, top: 100 }, { width: 200, left: 584, top: 100, height: 668 }],
    ['right, start, as tall as the room over the anchor edge', { placeRightStart: true }, { ...middle, top: 600 }, { width: 200, left: 584, top: 0, height: 632 }],
  ];
  const ANCHOR_PARTLY_OFF: Case[] = [
    ['right, start, its anchor cut by the top', { placeRightStart: true }, { ...middle, top: -12 }, { ...size, left: 584, top: -12 }],
    ['right, start, its anchor cut by the bottom', { placeRightStart: true }, { ...middle, top: 748 }, { ...size, left: 584, top: 660 }],
    ['under, start, its anchor cut by the left edge', { placeBottomStart: true }, { ...middle, left: -20 }, { ...size, left: -20, top: 406 }],
  ];

  const open = (place: Partial<PopupProps>) => {
    render(wrap(<Anchored place={place} />));
    settle();
    return screen.getByTestId('popup');
  };
  const isPlacedByScript = (popup: HTMLElement) => popup.style.getPropertyValue('position-area') === '';
  const shiftedBy = (x: number, y: number, placed: Box) => ({ ...placed, left: placed.left - x, top: placed.top - y });
  // down, sideways, sideways on a right-to-left page (it counts down from 0), and a little of both
  const SCROLLS = [[0, 600], [600, 0], [-600, 0], [40, 60]] as const;

  it.each(ALIGNED)('should place a shifted popup beside its anchor: %s', (_, place, anchor, placed) => {
    for (const [x, y] of SCROLLS) {
      setScroll(x, y);
      boxes = { anchor, popup: shiftedBy(x, y, placed) };
      const popup = open(place);
      expect(isPlacedByScript(popup)).toBe(true);
      expect({ scroll: [x, y], left: drawnLeft(popup.style, placed.width), top: popup.style.top }).toEqual({ scroll: [x, y], left: placed.left, top: `${placed.top}px` });
      cleanup();
    }
  });

  it.each(AT_AN_EDGE)('should place a shifted popup beside its anchor and on the screen: %s', (_, place, anchor, placed) => {
    for (const [x, y] of SCROLLS) {
      setScroll(x, y);
      boxes = { anchor, popup: shiftedBy(x, y, placed) };
      const popup = open(place);
      expect(isPlacedByScript(popup)).toBe(true);
      const left = drawnLeft(popup.style, placed.width);
      const top = parseFloat(popup.style.top);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + placed.width).toBeLessThanOrEqual(SCREEN.width);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top + placed.height).toBeLessThanOrEqual(SCREEN.height);
      // on the side the browser took, and level with its anchor
      if (place.placeBottomStart) {
        expect(top).toBe(placed.top);
        expect(left).toBeLessThan(anchor.left + anchor.width);
        expect(left + placed.width).toBeGreaterThan(anchor.left);
      } else {
        expect(left).toBe(placed.left);
        expect(top).toBeLessThan(anchor.top + anchor.height);
        expect(top + placed.height).toBeGreaterThan(anchor.top);
      }
      cleanup();
    }
  });

  // At every scroll offset: a popup that stands on its anchor's bottom edge looks like one that hangs
  // from its top edge, shifted by the difference of their heights, and one the browser keeps on the
  // screen looks like one shifted by as much as it was moved.
  it.each([...ALIGNED, ...AT_AN_EDGE, ...ANCHOR_PARTLY_OFF])('should leave a popup to the browser that has it in its place: %s', (_, place, anchor, placed) => {
    boxes = { anchor, popup: placed };
    const popup = open(place);
    scrollThrough(upTo(720).flatMap((by) => [[0, by], [by, 0], [-by, 0]] as const));
    scrollThrough(upTo(720, 5, 25).map((by) => [by, by] as const));
    expect(isPlacedByScript(popup)).toBe(false);
  });

  it.each([
    ['beside its anchor, when the page scrolls down', { placeRightStart: true }, 0, 300, { ...size, left: 584, top: 370 }],
    ['under its anchor, when the page scrolls sideways', { placeBottom: true }, 300, 0, { ...size, left: 440, top: 406 }],
  ] as [string, Partial<PopupProps>, number, number, Box][])('should check again a popup that is open %s', (_, place, x, y, placed) => {
    boxes = { anchor: middle, popup: placed };
    const popup = open(place);
    expect(isPlacedByScript(popup)).toBe(false);

    setScroll(x, y);
    boxes.popup = shiftedBy(x, y, placed);
    scrollWindow();

    expect(isPlacedByScript(popup)).toBe(true);
    expect([drawnLeft(popup.style, placed.width), popup.style.top]).toEqual([placed.left, `${placed.top}px`]);
  });
});

// The page and the window around the popup: the browser gives a shifted popup the room of the window on one
// axis and the room of the page on the other, once the page is only a little larger than the window that way.
// A right-to-left page starts at the window's right edge and reaches to the left, to negative offsets.
describe('Popup: a page a little larger than its window, or one that runs right to left', () => {
  type PageBox = { view: { width: number; height: number }; width: number; height: number; dir: 'ltr' | 'rtl' };
  const SIDES = ['Right', 'Left', 'Bottom', 'Top'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
  const original = { innerWidth: window.innerWidth, innerHeight: window.innerHeight };
  const root = document.documentElement;
  const define = (target: object, values: Record<string, number>) => Object.entries(values)
    .forEach(([name, value]) => Object.defineProperty(target, name, { value, configurable: true, writable: true }));

  const setPage = ({ view, width, height, dir }: PageBox) => {
    root.dir = dir;
    root.style.direction = dir;
    define(window, { innerWidth: view.width, innerHeight: view.height });
    define(root, { clientWidth: view.width, clientHeight: view.height, scrollWidth: width, scrollHeight: height });
    define(document.body, { scrollWidth: width, scrollHeight: height });
  };
  afterEach(() => {
    root.removeAttribute('dir');
    root.removeAttribute('style');
    define(window, original);
    for (const name of ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight']) {
      delete (root as unknown as Record<string, unknown>)[name];
      delete (document.body as unknown as Record<string, unknown>)[name];
    }
  });

  const open = (place: string) => {
    render(wrap(<Anchored place={{ [place]: true }} />));
    settle();
    return screen.getByTestId('popup');
  };
  const isPlacedByScript = (popup: HTMLElement) => popup.style.getPropertyValue('position-area') === '';

  /** What is wrong with the place of a popup: it belongs 4px from its anchor on one side, inside the window
   *  and level with the anchor. */
  const misplaced = (popup: Box, anchor: Box, place: string, view: PageBox['view']): string[] => {
    const block = /Top|Bottom/.test(place);
    const [from, to, start, end] = block
      ? [anchor.top, anchor.top + anchor.height, popup.top, popup.top + popup.height]
      : [anchor.left, anchor.left + anchor.width, popup.left, popup.left + popup.width];
    const [crossFrom, crossTo, crossStart, crossEnd] = block
      ? [anchor.left, anchor.left + anchor.width, popup.left, popup.left + popup.width]
      : [anchor.top, anchor.top + anchor.height, popup.top, popup.top + popup.height];
    const wrong: string[] = [];
    if (![from - end, start - to].some((gap) => Math.abs(gap - 4) <= 1)) wrong.push('not beside its trigger');
    if (crossEnd < crossFrom || crossStart > crossTo) wrong.push('not level with its trigger');
    if (popup.left < 0 || popup.top < 0 || popup.left + popup.width > view.width || popup.top + popup.height > view.height) wrong.push('out of the window');
    return wrong;
  };

  // `given`: the left and top WebKit 26 gave a popup of each placement (in the order of SIDES), measured on a
  // button in a fixed box
  type Shifted = { name: string; page: PageBox; scroll: [number, number]; anchor: Box; size: { width: number; height: number }; given: [number, number][] };
  const SHIFTED: Shifted[] = [
    {
      name: 'a page a little wider than the window, scrolled down, the trigger near the left edge',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'ltr' }, scroll: [0, 700],
      anchor: { left: 16, top: 317.5, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [85.33, -382.5], [85.33, -425.5], [85.33, -382.5], [85.33, -382.5], [0, -425.5], [85.33, -382.5],
        [16, -346.5], [0, -346.5], [16, -346.5], [16, -346.5], [0, -346.5], [16, -346.5],
      ],
    },
    {
      name: 'a page a little wider than the window, scrolled down, the trigger in the bottom right corner',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'ltr' }, scroll: [0, 700],
      anchor: { left: 293.67, top: 619, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [147.67, -81], [233, -124], [147.67, -81], [147.67, -81], [147.67, -124], [147.67, -81],
        [217, -45], [233, -45], [217, -45], [217, -45], [233, -45], [217, -45],
      ],
    },
    {
      name: 'a page a little wider than the window, scrolled down and to its end, the trigger near the left edge',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'ltr' }, scroll: [10, 700],
      anchor: { left: 16, top: 317.5, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [75.33, -382.5], [75.33, -425.5], [75.33, -382.5], [75.33, -382.5], [-10, -425.5], [75.33, -382.5],
        [6, -346.5], [0, -346.5], [6, -346.5], [6, -346.5], [0, -346.5], [6, -346.5],
      ],
    },
    {
      name: 'a page a little wider than the window, scrolled down and to its end, the trigger in the bottom right corner',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'ltr' }, scroll: [10, 700],
      anchor: { left: 293.67, top: 619, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [137.67, -81], [233, -124], [137.67, -81], [137.67, -81], [137.67, -124], [137.67, -81],
        [207, -45], [233, -45], [207, -45], [207, -45], [233, -45], [207, -45],
      ],
    },
    {
      name: 'a right-to-left page, scrolled sideways, the trigger near the left edge',
      page: { view: { width: 1000, height: 480 }, width: 3000, height: 1088, dir: 'rtl' }, scroll: [-300, 0],
      anchor: { left: 16, top: 224, width: 65.33, height: 32 }, size: { width: 146, height: 122 },
      given: [
        [385.33, 224], [385.33, 179], [385.33, 134], [166, 224], [166, 179], [166, 134],
        [316, 260], [275.67, 260], [235.33, 260], [316, 98], [275.67, 98], [235.33, 98],
      ],
    },
    {
      name: 'a right-to-left page, scrolled sideways, the trigger in the bottom right corner',
      page: { view: { width: 1000, height: 480 }, width: 3000, height: 1088, dir: 'rtl' }, scroll: [-300, 0],
      anchor: { left: 918.67, top: 432, width: 65.33, height: 32 }, size: { width: 146, height: 122 },
      given: [
        [1068.67, 342], [1154, 387], [1068.67, 342], [1068.67, 342], [1068.67, 387], [1068.67, 342],
        [1138, 306], [1138, 306], [1138, 306], [1138, 306], [1138, 306], [1138, 306],
      ],
    },
    {
      name: 'a right-to-left page a little wider than the window, scrolled down and to its end, the trigger near the left edge',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'rtl' }, scroll: [-10, 700],
      anchor: { left: 16, top: 317.5, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [95.33, -382.5], [95.33, -425.5], [95.33, -382.5], [95.33, -382.5], [0, -425.5], [95.33, -382.5],
        [26, -346.5], [0, -346.5], [26, -346.5], [26, -346.5], [0, -346.5], [26, -346.5],
      ],
    },
    {
      name: 'a right-to-left page a little wider than the window, scrolled down and to its end, the trigger in the bottom right corner',
      page: { view: { width: 375, height: 667 }, width: 385, height: 1462, dir: 'rtl' }, scroll: [-10, 700],
      anchor: { left: 293.67, top: 619, width: 65.33, height: 32 }, size: { width: 142, height: 118 },
      given: [
        [157.67, -81], [243, -124], [157.67, -81], [157.67, -81], [157.67, -124], [157.67, -81],
        [227, -45], [233, -45], [227, -45], [227, -45], [233, -45], [227, -45],
      ],
    },
  ];

  it.each(SHIFTED.map((shifted) => [shifted.name, shifted] as const))('should place a shifted popup beside its anchor on %s', (_, { page, scroll, anchor, size, given }) => {
    setPage(page);
    setScroll(...scroll);
    const wrong: string[] = [];
    SIDES.forEach((place, i) => {
      const [left, top] = given[i];
      boxes = { anchor, popup: { left, top, ...size } };
      const { style } = open(place);
      const placed = { ...size, left: drawnLeft(style, size.width), top: parseFloat(style.top) };
      const what = style.getPropertyValue('position-area') !== '' ? ['left where the browser put it'] : misplaced(placed, anchor, place, page.view);
      wrong.push(...what.map((mistake) => `${place}: ${mistake}`));
      cleanup();
    });
    expect(wrong).toEqual([]);
  });

  /** Where Chromium, Firefox and, on a page that is not scrolled, WebKit put a popup: on the first of these
   *  sides and edges where it fits in the window, a centred one pushed along its anchor as far as it must.
   *  None: it fits on none of them. (Checked against 216 boxes of Chromium and Firefox at every edge.) */
  const inPlace = (place: string, anchor: Box, size: { width: number; height: number }, view: PageBox['view']): Box | null => {
    const [, side, align = ''] = /^place(Top|Bottom|Left|Right)(Start|End)?$/.exec(place)!;
    const block = side === 'Top' || side === 'Bottom';
    const across = { Top: 'Bottom', Bottom: 'Top', Left: 'Right', Right: 'Left' }[side]!;
    const other = align === 'Start' ? 'End' : 'Start';
    const options = align
      ? (block ? [[side, align], [across, align], [side, other], [across, other]] : [[side, align], [side, other], [across, align], [across, other]])
      : [[side, ''], [across, '']];
    for (const [on, at] of options) {
      const cross = (start: number, length: number, own: number, limit: number) =>
        at === 'Start' ? start : at === 'End' ? start + length - own : Math.max(0, Math.min(start + (length - own) / 2, limit - own));
      const left = on === 'Left' ? anchor.left - 4 - size.width : on === 'Right' ? anchor.left + anchor.width + 4 : cross(anchor.left, anchor.width, size.width, view.width);
      const top = on === 'Top' ? anchor.top - 4 - size.height : on === 'Bottom' ? anchor.top + anchor.height + 4 : cross(anchor.top, anchor.height, size.height, view.height);
      if (left >= 0 && top >= 0 && left + size.width <= view.width && top + size.height <= view.height) return { left, top, ...size };
    }
    return null;
  };

  const view = { width: 1024, height: 768 };
  const NEVER: [string, PageBox, (by: number) => [number, number][]][] = [
    ['a page a little wider than the window', { view, width: 1034, height: 3000, dir: 'ltr' }, (by) => [[0, by], [10, by]]],
    ['a page a little taller than the window', { view, width: 3000, height: 778, dir: 'ltr' }, (by) => [[by, 0], [by, 10]]],
    ['a right-to-left page', { view, width: 3000, height: 3000, dir: 'rtl' }, (by) => [[-by, 0], [-by, by]]],
    ['a right-to-left page a little wider than the window', { view, width: 1034, height: 3000, dir: 'rtl' }, (by) => [[0, by], [-10, by]]],
  ];

  it.each(NEVER)('should leave every popup that is in its place to the browser at every scroll offset of %s', (_, page, offsets) => {
    setPage(page);
    const taken: string[] = [];
    let seen = 0;
    for (const left of [16, 472, 928]) {
      for (const top of [16, 368, 720]) {
        for (const place of SIDES) {
          const anchor = { left, top, width: 80, height: 32 };
          const placed = inPlace(place, anchor, { width: 200, height: 120 }, page.view);
          // one centred beside an anchor at that edge of the window: the browser puts it over its anchor
          if (!placed || (left !== 472 && place === (left === 16 ? 'placeLeft' : 'placeRight'))) continue;
          seen++;
          setScroll(0, 0);
          boxes = { anchor, popup: placed };
          const popup = open(place);
          // two places that differ by the scroll offset could be taken for each other: a popup of this size
          // and its anchor have them up to 300px apart. (Every fourth offset here, on one of the two kinds of
          // page scroll, and the rest with the next anchors and placements: each place comes up at several.)
          scrollThrough(upTo(400, 5 + 5 * (seen % 4), 20).map((by, i) => offsets(by)[(i + (seen >> 2)) % 2]));
          if (isPlacedByScript(popup)) taken.push(`${place}, anchor at ${left}, ${top}`);
          cleanup();
        }
      }
    }
    expect(seen).toBeGreaterThan(90);
    expect(taken).toEqual([]);
  }, 30_000);

  // On a phone a popup beside its anchor often has room on neither side: the browsers push it into the window on
  // the side asked for, over its anchor. It has no gap to its anchor there and looked like a shifted one, which
  // the script then placed off the side of the screen. (No browser does that above or below an anchor: a popup
  // too tall for the room there is as tall as the room.)
  describe('with room for the popup on neither side of its anchor', () => {
    const phone = { width: 375, height: 500 };
    const BESIDE = { width: 262, height: 118 };
    /** Where Chromium and Firefox put it on every page, and WebKit on one that is not scrolled (measured). */
    const pushedIn = (place: string, anchor: Box): Box => {
      const [, side, align] = /^place(Left|Right)(Start|End)?$/.exec(place)!;
      const level = align === 'Start' ? anchor.top : align === 'End' ? anchor.top + anchor.height - BESIDE.height : anchor.top + (anchor.height - BESIDE.height) / 2;
      return { ...BESIDE, left: side === 'Left' ? 0 : phone.width - BESIDE.width, top: Math.max(0, Math.min(level, phone.height - BESIDE.height)) };
    };
    const CASES = SIDES.filter((place) => /Left|Right/.test(place)).flatMap((place) => [[94, 200], [140, 200], [94, 460], [140, 8]]
      .map(([left, top]) => ({ place, anchor: { left, top, width: 65.33, height: 32 } })));
    const nameOf = ({ place, anchor }: { place: string; anchor: Box }) => `${place}, anchor at ${anchor.left}, ${anchor.top}`;

    const PAGES: [string, PageBox, (readonly [number, number])[]][] = [
      ['a little taller than the window, scrolled to its end', { view: phone, width: 375, height: 510, dir: 'ltr' }, [[0, 10]]],
      ['a little wider than the window, scrolled to its end', { view: phone, width: 385, height: 1500, dir: 'ltr' }, [[10, 0], [10, 10], [10, 300]]],
      ['that runs right to left, a little wider than the window, scrolled to its end', { view: phone, width: 385, height: 1500, dir: 'rtl' }, [[-10, 0], [-10, 300]]],
      ['that scrolls both ways, at every offset', { view: phone, width: 3000, height: 3000, dir: 'ltr' }, upTo(300, 5, 10).flatMap((by) => [[0, by], [by, 0]] as const)],
    ];
    it.each(PAGES)('should leave a popup that the browser pushed into the window where it is, on a page %s', (_, page, offsets) => {
      setPage(page);
      const taken: string[] = [];
      for (const { place, anchor } of CASES) {
        setScroll(0, 0);
        boxes = { anchor, popup: pushedIn(place, anchor) };
        const popup = open(place);
        scrollThrough(offsets);
        if (isPlacedByScript(popup)) taken.push(nameOf({ place, anchor }));
        cleanup();
      }
      expect(taken).toEqual([]);
    });

    // `given`: where WebKit 26 puts Right Start, Right, Right End, Left Start, Left and Left End popups of 262 by
    // 118px on these pages (measured, on a button in a fixed bar)
    const WEBKIT: [string, PageBox, [number, number], [number, number], [number, number][]][] = [
      ['a page scrolled down', { view: phone, width: 375, height: 1128, dir: 'ltr' }, [0, 300], [140, 200],
        [[113, -100], [113, -143], [113, -186], [0, -100], [0, -143], [0, -186]]],
      ['a page scrolled down, the anchor at the bottom', { view: phone, width: 375, height: 1128, dir: 'ltr' }, [0, 300], [94, 460],
        [[113, 160], [113, 117], [113, 74], [0, 160], [0, 117], [0, 74]]],
      ['a page a little taller than the window, scrolled to its end', { view: phone, width: 375, height: 510, dir: 'ltr' }, [0, 10], [140, 200],
        [[113, 190], [113, 147], [113, 104], [0, 190], [0, 147], [0, 104]]],
      ['a page a little wider than the window, scrolled to its end', { view: phone, width: 385, height: 1128, dir: 'ltr' }, [10, 0], [140, 200],
        [[113, 200], [113, 157], [113, 114], [-10, 200], [-10, 157], [-10, 114]]],
      ['a page a little wider than the window, scrolled down and to its end', { view: phone, width: 385, height: 1128, dir: 'ltr' }, [10, 300], [140, 200],
        [[113, -100], [113, -143], [113, -186], [-10, -100], [-10, -143], [-10, -186]]],
    ];
    it.each(WEBKIT)('should end up in the window, level with its anchor, on %s where WebKit puts it elsewhere', (_, page, scroll, [left, top], given) => {
      setPage(page);
      setScroll(...scroll);
      const anchor = { left, top, width: 65.33, height: 32 };
      const wrong: string[] = [];
      SIDES.slice(0, 6).forEach((place, i) => {
        boxes = { anchor, popup: { ...BESIDE, left: given[i][0], top: given[i][1] } };
        const popup = open(place);
        // placed by script, or left where it was when that is its place
        const at = isPlacedByScript(popup) ? { left: drawnLeft(popup.style, boxes.popup.width), top: parseFloat(popup.style.top) } : boxes.popup;
        const want = pushedIn(place, anchor);
        if (Math.abs(at.left - want.left) > 1 || Math.abs(at.top - want.top) > 1) wrong.push(`${place}: at ${at.left}, ${at.top}, not ${want.left}, ${want.top}`);
        cleanup();
      });
      expect(wrong).toEqual([]);
    });
  });
});

// A menu too tall for the room above and below its trigger is as tall as the room on the side with more. WebKit
// works that out for the trigger one page scroll higher than it is, when that is in a fixed header: under a trigger
// at 14px, with the page scrolled by 20px, the list started 20px too high and ran to the window's bottom edge. It
// lay over its trigger like a popup that was pushed into the window for want of room, and was left there.
describe('Popup: a tall popup that lies over its trigger on a page scrolled a little', () => {
  const VIEW = { width: 1024, height: 768 };
  const PLACES = ['Bottom', 'Top'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));

  it.each(PLACES)('should be placed under its trigger, as tall as the room there: %s', (place) => {
    const wrong: string[] = [];
    for (const trigger of [14, 25, 100]) {
      const under = trigger + 32 + 4;
      for (const scroll of [3, 10, 20, 40, 60, 100]) {
        const top = under - scroll;
        setScroll(0, scroll);
        const anchor = { top: trigger, left: 400, width: 80, height: 32 };
        const left = place.endsWith('Start') ? 400 : place.endsWith('End') ? 280 : 340;
        boxes = { anchor, popup: { top, left, width: 200, height: VIEW.height - top } };
        render(wrap(<Anchored place={{ [place]: true }} />));
        settle();
        const { style } = screen.getByTestId('popup');
        const at = style.top === '' ? 'left where the browser put it' : [style.top, style.left, style.maxHeight].join(' ');
        if (at !== `${under}px ${left}px ${VIEW.height - under}px`) wrong.push(`trigger at ${trigger}, scrolled by ${scroll}: ${at}`);
        cleanup();
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('Focus returned to a trigger after a press outside', () => {
  it('should not scroll the page to a Menu trigger when focus had dropped to the body', () => {
    render(wrap(
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem>Copy</MenuItem>
      </Menu>
    ));
    const trigger = screen.getByTestId('trigger');
    fireEvent.click(trigger);
    act(() => { jest.advanceTimersByTime(400); });

    const focus = jest.spyOn(trigger, 'focus');
    // a press on something that takes no focus: focus drops to the body
    (document.activeElement as HTMLElement).blur();
    fireEvent.mouseDown(document.body);
    act(() => { jest.advanceTimersByTime(400); });

    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(trigger);
  });

  it('should still move the view to the trigger when Escape closes the menu from inside', () => {
    render(wrap(
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem data-testid="item">Copy</MenuItem>
      </Menu>
    ));
    const trigger = screen.getByTestId('trigger');
    fireEvent.click(trigger);
    act(() => { jest.advanceTimersByTime(400); });
    expect(document.activeElement).toBe(screen.getByTestId('item'));

    const focus = jest.spyOn(trigger, 'focus');
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });
    act(() => { jest.advanceTimersByTime(400); });

    expect(focus).toHaveBeenCalledWith(undefined);
    expect(document.activeElement).toBe(trigger);
  });
});
