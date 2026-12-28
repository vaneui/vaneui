import '@testing-library/jest-dom';
import { Profiler, StrictMode, useEffect, useLayoutEffect, useRef } from 'react';
import { render, fireEvent, act, screen, cleanup } from '@testing-library/react';

import { Popup, Text, ThemeProvider, defaultTheme, type PopupProps } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A popup taller than the room on both sides of its trigger is as tall as the room on the side with more, and
// scrolls inside. It stays beside its trigger, as tall as the room there, for as long as it is open, and its
// list stays where the reader scrolled it to. WebKit loses that position when it chooses between the position
// options of a popup again, which it does on every style change inside it, so Popup.tsx places such a popup
// itself. These tests say what the reader gets, whichever way the popup is placed: by the browser, tied to its
// trigger with anchor() or at a place on the screen.
// The browser side of this is in e2e/popup-edges.spec.ts ("A popup that scrolls inside").
// jsdom has no CSS.supports and no layout: the anchor path is switched on for this file (the check is made
// once and remembered) and the engine below stands in for the layout.

const originalCSS = (globalThis as { CSS?: unknown }).CSS;
const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { CSS?: unknown }).CSS = { supports: () => true };
afterAll(() => {
  (globalThis as { CSS?: unknown }).CSS = originalCSS;
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = originalResizeObserver;
});

type Box = { top: number; left: number; width: number; height: number };
type Side = 'top' | 'bottom' | 'left' | 'right';
/** `center` is a placement without -start or -end. */
type Align = 'start' | 'end' | 'center';
type Placed = Box & { placement: string };
const bottomOf = (box: Box) => box.top + box.height;
const rightOf = (box: Box) => box.left + box.width;
const rounded = ({ top, left, width, height }: Box): Box => {
  const round = (n: number) => Math.round(n * 10) / 10;
  return { top: round(top), left: round(left), width: round(width), height: round(height) };
};

const TRIGGER = { top: 300, left: 400, width: 80, height: 32 };
const WINDOW = [1024, 667] as const;
// as wide as its content, unless a test says otherwise
const WIDTH = 200;
// the popup's border and padding, above and below its list
const FRAME = 6;

/* The engine, as far as these tests need it.
   - The browser places a popup that has position options: on the side asked for or the other one, where all of it
     fits, else as tall as the room on the side with more (a capped @position-try option, which has no gap to its
     trigger once it turned to the left). A popup without options is where its insets put it: px on the screen,
     or tied to an edge of its trigger with `calc(anchor(edge) + Npx)`, which follows the trigger by itself.
     (jsdom keeps an anchor() in an inset only inside such a calc(), and no min() in a height.) Between a left and a
     right inset there is that much room for its width, and it is at the one its `justify-self` names, or at the right
     one with a left margin of `auto`; without one, the room goes on to the edge of the window.
   - The open animation runs while `data-state` is `entering`. It draws the popup at 95% around its centre: its
     bounding box shows that, its layout sizes (offsetHeight, the computed height) do not.
   - `webkit`: the first layout after a style change runs the options from the first one, where the popup is as
     tall as its content or its own limits. The list then has less to scroll, or nothing, and its scrollTop is cut
     to that. Every frame changes a style here, as a hovered item or the scroll fade does. In a fixed box
     (`inFixedBox`) the trigger's place is taken one page scroll too high.
   - The others keep the scroll position. After a page scroll they have an anchored popup in its new place only in
     the next frame they draw: measured before, it is where it was.
   - A smooth scroll of the list (`glide`) ends when a script writes the scrollTop, and when the list is laid out
     taller than it was, however briefly. */
type Engine = 'webkit' | 'others';
let engine: Engine;
let trigger: Box;
let content: number;
let contentWidth: number;
let matchesTrigger: boolean;
let asked: { side: Side; align: Align };
let gap: number;
let inFixedBox: boolean;
let animates: boolean;
let behind: number;
let scrollTop: number;
let laidOut: string | null;
let listWas: number;
let glidingTo: number | null;
let readerAt: number; // where the reader left the list, or sent it
let needless: number[];
let reads: number;
let renders: number;
let observers: { callback: () => void; sizes: Map<Element, number | undefined> }[];

const popupNow = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const listOf = (popup: HTMLElement) => popup.querySelector<HTMLElement>('.vane-popup-scroll')!;
const isList = (el: Element) => el.classList.contains('vane-popup-scroll');
/** The first thing in the list, which stands for all of its content. */
const isContent = (el: Element) => el.parentElement !== null && isList(el.parentElement) && !el.previousElementSibling;
const isAnimating = (popup: HTMLElement) => animates && popup.dataset.state === 'entering';
const computedStyle = window.getComputedStyle.bind(window);

/** The px of a height or a limit; none is Infinity. */
const px = (value: string): number => {
  if (['', 'none', 'auto', 'fit-content'].includes(value)) return Infinity;
  const smallest = /^min\((.*)\)$/.exec(value);
  if (smallest) return Math.min(...smallest[1].split(',').map((part) => px(part.trim())));
  const plain = /^(?:calc\()?(-?[\d.]+)px\)?$/.exec(value);
  if (!plain) throw new Error(`The layout of this test cannot resolve the length "${value}"`);
  return parseFloat(plain[1]);
};
/** Where an inset puts its edge of the popup on the screen, or NaN for none. */
const inset = (popup: HTMLElement, edge: Side, anchor: Box): number => {
  const value = popup.style.getPropertyValue(edge);
  if (!value || value === 'auto') return NaN;
  // the right and the bottom inset count from the far edges of the window
  const [far, sign] = edge === 'right' ? [window.innerWidth, -1] : edge === 'bottom' ? [window.innerHeight, -1] : [0, 1];
  const edges: Record<string, number> = {
    top: anchor.top, left: anchor.left, bottom: bottomOf(anchor), right: rightOf(anchor),
    center: edge === 'top' || edge === 'bottom' ? anchor.top + anchor.height / 2 : anchor.left + anchor.width / 2,
  };
  const sum = value.replace(/anchor\((?:--[\w-]+ )?(top|right|bottom|left|center)\)/g, (_, name) => `${sign * (edges[name] - far)}px`).replace(/^calc\((.*)\)$/, '$1');
  if (!/^-?[\d.]+px( [+-] -?[\d.]+px)*$/.test(sum)) throw new Error(`The layout of this test cannot resolve "${edge}: ${value}"`);
  const length = sum.split(/ (?=[+-] )/).reduce((total, term) => total + (term.startsWith('- ') ? -1 : 1) * parseFloat(term.replace(/^[+-] /, '')), 0);
  const margin = popup.style.getPropertyValue(`margin-${edge}`);
  return far + sign * (length + (margin && margin !== 'auto' ? px(margin) : 0));
};

/** As tall as the popup is with nothing but its own limits. */
const listLimit = (popup: HTMLElement) => px(computedStyle(listOf(popup)).maxHeight);
const natural = (popup: HTMLElement) => FRAME + Math.min(content, listLimit(popup));

/** As wide as its content, as far as there is room for that, or with `matchWidth` as its trigger, within the limits
 *  of its own. (jsdom keeps no `anchor-size(width)` in the width: there it is empty.) */
const widthOf = (popup: HTMLElement, room = Infinity) => {
  const { width, minWidth, maxWidth } = computedStyle(popup);
  const wanted = px(width) < Infinity ? px(width) : matchesTrigger ? trigger.width : Math.min(contentWidth, room);
  return Math.max(parseFloat(minWidth) || 0, Math.min(wanted, px(maxWidth)));
};

/** The first side or edge if `size` fits there, else the other one if it fits there or has more room. */
const pick = <K extends string>(rooms: Record<K, number>, first: K, other: K, size: number): K =>
  (size <= rooms[first] || (size > rooms[other] && rooms[first] >= rooms[other]) ? first : other);
/** The place beside `anchor` that a popup of this size belongs in: all of it, or as tall as the room there. */
function beside(anchor: Box, height: number, cappedLeftGap = gap, width = contentWidth): Placed {
  const { side, align } = asked;
  if (align === 'center') return centredOn(anchor, height, width);
  if (side === 'top' || side === 'bottom') {
    const room = { top: anchor.top - gap, bottom: window.innerHeight - bottomOf(anchor) - gap };
    const on = pick(room, side, side === 'top' ? 'bottom' : 'top', height);
    const tall = Math.min(height, room[on]);
    const left = align === 'end' ? rightOf(anchor) - width : anchor.left;
    return { left, width, height: tall, top: on === 'top' ? anchor.top - gap - tall : bottomOf(anchor) + gap, placement: `${on}-${align}` };
  }
  const on = pick({ left: anchor.left - gap, right: window.innerWidth - rightOf(anchor) - gap }, side, side === 'left' ? 'right' : 'left', width);
  // it hangs down from the trigger's top edge, or stands on its bottom edge
  const room = { start: window.innerHeight - anchor.top, end: bottomOf(anchor) };
  const edge = pick(room, align, align === 'start' ? 'end' : 'start', height);
  const tall = Math.min(height, room[edge]);
  const left = on === 'right' ? rightOf(anchor) + gap : anchor.left - width - (tall < height ? cappedLeftGap : gap);
  return { left, width, height: tall, top: edge === 'start' ? anchor.top : bottomOf(anchor) - tall, placement: `${on}-${edge}` };
}

/** The same for one that is centred on it, and pushed along it as far as that keeps it in the window. */
function centredOn(anchor: Box, height: number, width = contentWidth): Placed {
  const across = asked.side === 'top' || asked.side === 'bottom';
  asked = { ...asked, align: 'start' };
  const { placement, ...box } = beside(anchor, across ? height : 0, gap, width);
  asked = { ...asked, align: 'center' };
  const tall = across ? box.height : Math.min(height, window.innerHeight);
  const pushed = (from: number, room: number, size: number) => Math.max(0, Math.min(from, room - size));
  return {
    width, height: tall, placement: placement.replace('-start', ''),
    left: across ? pushed(anchor.left + (anchor.width - width) / 2, window.innerWidth, width) : box.left,
    top: across ? box.top : pushed(anchor.top + (anchor.height - tall) / 2, window.innerHeight, tall),
  };
}

const runsOptions = (popup: HTMLElement) =>
  !['', 'none'].includes(popup.style.getPropertyValue('position-area')) && popup.style.getPropertyValue('position-try-fallbacks') !== 'none';

function layoutBox(popup: HTMLElement): Box {
  const limit = px(computedStyle(popup).maxHeight);
  const anchor = { ...trigger, top: trigger.top + behind - (inFixedBox && engine === 'webkit' ? window.scrollY : 0) };
  if (runsOptions(popup)) return beside(anchor, Math.min(natural(popup), limit), 0, widthOf(popup));
  const [top, bottom, left, right] = (['top', 'bottom', 'left', 'right'] as const).map((edge) => inset(popup, edge, anchor));
  const given = px(popup.style.height);
  const tall = Math.min(given < Infinity ? given : bottom > top ? bottom - top : natural(popup), limit);
  const width = widthOf(popup, (Number.isNaN(right) ? window.innerWidth : right) - (Number.isNaN(left) ? 0 : left));
  const atRight = left < Infinity && right < Infinity && (popup.style.marginLeft === 'auto' || /right|end/.test(popup.style.justifySelf));
  // one that nothing has placed yet is in the corner of the window
  const place = (start: number, end: number, size: number) => (!Number.isNaN(start) ? start : Number.isNaN(end) ? 0 : end - size);
  return { width, height: tall, left: place(atRight ? NaN : left, right, width), top: place(top, bottom, tall) };
}
const listHeight = (popup: HTMLElement) => Math.min(layoutBox(popup).height - FRAME, listLimit(popup));

function layOut() {
  const popup = popupNow();
  if (!popup) return;
  const list = listHeight(popup);
  if (list > listWas + 0.5) glidingTo = null;
  listWas = list;
  const before = scrollTop;
  const style = popup.style.cssText + popup.className + listOf(popup).style.cssText;
  if (engine === 'webkit' && runsOptions(popup) && style !== laidOut) {
    const limit = Math.min(px(computedStyle(popup).maxHeight), natural(popup));
    scrollTop = Math.min(scrollTop, Math.max(0, content - (limit - FRAME)));
  }
  laidOut = style;
  scrollTop = Math.max(0, Math.min(scrollTop, content - list));
  if (scrollTop !== before) glidingTo = null;
}

/** The size a ResizeObserver compares, in one number. */
const sizeOf = (el: Element) => {
  const popup = popupNow();
  const both = ({ width, height }: Box) => width * 10000 + height;
  if (el instanceof HTMLElement && el.dataset.testid === 'anchor') return both(trigger);
  return !popup ? 0 : el === popup ? both(layoutBox(popup)) : isList(el) ? listHeight(popup) : isContent(el) ? content : 0;
};
const deliverSizes = () => observers.forEach(({ callback, sizes }) => {
  const changed = Array.from(sizes).filter(([el, size]) => el.isConnected && sizeOf(el) !== size);
  changed.forEach(([el]) => sizes.set(el, sizeOf(el)));
  if (changed.length > 0) callback();
});

type Drawn = { box: Box; scrollTop: number };
/** Draws a frame: the scroll that is under way, the timers and animation frames, the layout, the resize
 *  observers. Returns what is on the screen then. */
const frame = (): Drawn => {
  if (glidingTo !== null && popupNow()) {
    const to = glidingTo;
    scrollTop += Math.sign(to - scrollTop) * Math.min(40, Math.abs(to - scrollTop));
    act(() => { fireEvent.scroll(listOf(popupNow()!)); });
    if (scrollTop === to) glidingTo = null;
  }
  act(() => { jest.advanceTimersByTime(16); });
  behind = 0;
  laidOut = null;
  layOut();
  act(deliverSizes);
  layOut();
  const popup = popupNow();
  return { box: rounded(popup ? layoutBox(popup) : { top: 0, left: 0, width: 0, height: 0 }), scrollTop };
};
/** Lets `ms` go by and returns every frame drawn in that time. */
const frames = (ms = 100) => Array.from({ length: Math.ceil(ms / 16) }, frame);

const define = (values: Record<string, number>) => Object.entries(values)
  .forEach(([name, value]) => Object.defineProperty(window, name, { configurable: true, writable: true, value }));
const originalWindow = { innerWidth: window.innerWidth, innerHeight: window.innerHeight, scrollY: 0 };
afterAll(() => define(originalWindow));
const setWindow = (innerWidth: number, innerHeight: number) => define({ innerWidth, innerHeight });

const spies: jest.SpyInstance[] = [];
let errorSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  engine = 'webkit';
  trigger = TRIGGER;
  content = 515;
  contentWidth = WIDTH;
  matchesTrigger = false;
  asked = { side: 'bottom', align: 'start' };
  gap = 4;
  inFixedBox = false;
  animates = true;
  behind = 0;
  scrollTop = 0;
  laidOut = null;
  listWas = Infinity;
  glidingTo = null;
  readerAt = 0;
  needless = [];
  reads = 0;
  renders = 0;
  observers = [];
  setWindow(...WINDOW);
  define({ scrollY: 0 });
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    private readonly observer: (typeof observers)[number];
    constructor(callback: () => void) {
      this.observer = { callback, sizes: new Map() };
      observers.push(this.observer);
    }
    observe(el: Element) { this.observer.sizes.set(el, undefined); }
    unobserve(el: Element) { this.observer.sizes.delete(el); }
    disconnect() { this.observer.sizes.clear(); }
  };

  const drawnBox = (el: HTMLElement): Box => {
    const popup = popupNow();
    if (el.dataset.testid === 'anchor') return trigger;
    if (!popup?.contains(el)) return { top: 0, left: 0, width: 0, height: 0 };
    const outer = layoutBox(popup);
    const list = { ...outer, top: outer.top + FRAME / 2, height: listHeight(popup) };
    const box = el === popup ? outer : isList(el) ? list : { ...list, top: list.top - scrollTop, height: isContent(el) ? content : 0 };
    const scale = isAnimating(popup) ? 0.95 : 1;
    const [x, y] = [outer.left + outer.width / 2, outer.top + outer.height / 2];
    return { top: y + (box.top - y) * scale, left: x + (box.left - x) * scale, width: box.width * scale, height: box.height * scale };
  };
  /** A layout is made, and what it gives is read. */
  const read = <T,>(value: () => T): T => {
    reads++;
    layOut();
    return value();
  };
  spies.push(jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return read(() => {
      const box = drawnBox(this);
      return { ...box, x: box.left, y: box.top, right: rightOf(box), bottom: bottomOf(box), toJSON: () => box } as DOMRect;
    });
  }));
  for (const property of ['offsetHeight', 'clientHeight', 'scrollHeight'] as const) {
    spies.push(jest.spyOn(HTMLElement.prototype, property, 'get').mockImplementation(function (this: HTMLElement) {
      const popup = popupNow();
      if (this === document.documentElement) return property === 'scrollHeight' ? 3000 : window.innerHeight;
      if (!popup?.contains(this)) return 0;
      return read(() => {
        if (this === popup) return layoutBox(popup).height;
        if (isList(this)) return property === 'scrollHeight' ? Math.max(content, listHeight(popup)) : listHeight(popup);
        return isContent(this) ? content : 0;
      });
    }));
  }
  spies.push(jest.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    const style = computedStyle(el, pseudo);
    const popup = popupNow();
    if (!popup || (el !== popup && !isList(el))) return style;
    return read(() => {
      const box = el === popup ? layoutBox(popup) : { width: layoutBox(popup).width - FRAME, height: listHeight(popup) };
      const limit = px(style.maxHeight);
      style.setProperty('width', `${box.width}px`);
      style.setProperty('height', `${box.height}px`);
      style.setProperty('max-height', limit === Infinity ? 'none' : `${limit}px`);
      style.setProperty('transform', el === popup && isAnimating(popup) ? 'matrix(0.95, 0, 0, 0.95, 0, 0)' : 'none');
      return style;
    });
  }));
  spies.push(jest.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    return isList(this) ? read(() => scrollTop) : 0;
  }));
  // Only the popup writes here (the reader scrolls with `scrollList`). It may put a position back that the browser
  // has cut. Any other write stops a scroll that is under way, for nothing.
  spies.push(jest.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, value: number) {
    if (!isList(this)) return;
    layOut();
    if (value === scrollTop || scrollTop === readerAt) needless.push(value);
    scrollTop = value;
    glidingTo = null;
    layOut();
  }));
});

afterEach(() => {
  // all popups wait for one frame: left open by a test that failed, it would never come for the next ones
  cleanup();
  act(() => { jest.advanceTimersByTime(32); });
  spies.splice(0).forEach((spy) => spy.mockRestore());
  jest.useRealTimers();
  // React warns in the console about an update in the wrong place (flushSync in an effect), and about
  // position styles that replace each other in part
  const logged = errorSpy.mock.calls.map(([message]) => String(message));
  errorSpy.mockRestore();
  expect(logged).toEqual([]);
  expect(needless).toEqual([]);
});

/** The reader scrolls the list. */
const scrollList = (to: number) => {
  layOut();
  readerAt = to;
  scrollTop = to;
  laidOut = null;
  act(() => { fireEvent.scroll(listOf(popupNow()!)); });
};
/** The browser starts to scroll the list there, smoothly: the End key on a page with `scroll-behavior: smooth`. */
const glide = (to: number) => {
  layOut();
  glidingTo = to;
  readerAt = to;
};

type AppProps = { text?: string } & Partial<PopupProps>;
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);
const placeOf = ({ side, align }: typeof asked) => ({ [`place${capital(side)}${align === 'center' ? '' : capital(align)}`]: true });
function App({ text = 'Action number 1', children, ...props }: AppProps) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <ThemeProvider theme={defaultTheme}>
      <button ref={anchorRef} data-testid="anchor">Actions</button>
      <Profiler id="popup" onRender={() => { renders++; }}>
        <Popup anchorRef={anchorRef} open {...placeOf(asked)} noAnimation aria-label="Actions" data-testid="popup" {...props}>
          <Text data-testid="text">{text}</Text>
          {children}
        </Popup>
      </Profiler>
      <div data-testid="feed" />
    </ThemeProvider>
  );
}

const ask = (side: Side, align: Align) => { asked = { side, align }; };
const open = (props: AppProps = {}) => {
  matchesTrigger = !!props.matchWidth;
  const { rerender } = render(<App {...props} />);
  return { popup: screen.getByTestId('popup'), rerender: (next: AppProps = props) => rerender(<App {...next} />) };
};

const windowEvent = (type: string) => act(() => { window.dispatchEvent(new Event(type)); });
/** The page scrolls and takes the trigger with it. */
const scrollPage = (by: number) => {
  trigger = { ...trigger, top: trigger.top - by };
  if (engine === 'others') behind += by;
  windowEvent('scroll');
};
const resizeWindow = (width: number, height: number) => {
  setWindow(width, height);
  windowEvent('resize');
};

/** The popup is at this place, or has this much of it. */
const expectBox = (popup: HTMLElement, box: Partial<Box>) => {
  const at = layoutBox(popup);
  // (compared before the message is made, or two values a hair apart would round to different ones)
  if (Object.entries(box).some(([key, value]) => Math.abs(at[key as keyof Box] - value) > 0.5)) expect(rounded(at)).toEqual(rounded({ ...at, ...box }));
};
/** What a popup taller than its room gets: all the room beside its trigger, up to a limit of its own. */
const expectBeside = (popup: HTMLElement, limit = Infinity, width = contentWidth) => {
  const { placement, ...box } = beside(trigger, Math.min(natural(popup), limit), gap, width);
  expectBox(popup, box);
  expect(popup).toHaveAttribute('data-placement', placement);
};
/** How far a box is from the trigger: on the axis the popup opens on, and on the other one, where a popup that is
 *  level with it has less than 0. */
const awayFromTrigger = (box: Box) => {
  const x = Math.max(box.left - rightOf(trigger), trigger.left - rightOf(box));
  const y = Math.max(box.top - bottomOf(trigger), trigger.top - bottomOf(box));
  return asked.side === 'left' || asked.side === 'right' ? { gap: x, across: y } : { gap: y, across: x };
};
/** The browser chooses between the position options of the popup. */
const isLeftToTheBrowser = (popup: HTMLElement) => runsOptions(popup);

/** What the popup does while something happens: how often it reads a size or a place, writes a style and renders. */
const workDuring = (happens: () => void) => {
  const observer = new MutationObserver(() => {});
  observer.observe(popupNow()!, { attributeFilter: ['style'], subtree: true });
  const [readsBefore, rendersBefore] = [reads, renders];
  happens();
  const styles = observer.takeRecords().length;
  observer.disconnect();
  return { reads: reads - readsBefore, styles, renders: renders - rendersBefore };
};

// A height limit of the popup's own, given in each of the three ways. jsdom has no stylesheet of the library, so the
// class of `clampHeight`, whose limit goes by the popup's size, gets its rules here, as the classes of an app do.
const SIZES = { 200: 'sm', 260: 'md', 400: 'lg' } as const;
type Limit = keyof typeof SIZES;
const limitRules = document.createElement('style');
limitRules.textContent = Object.entries(SIZES)
  .map(([limit, size]) => `.max-h-\\(--max-height\\)[data-size="${size}"], .app-limit-${limit} { max-height: ${limit}px; }`).join('\n');
beforeAll(() => { document.head.append(limitRules); });
afterAll(() => { limitRules.remove(); });
const OWN_LIMITS: [string, (limit: Limit) => Partial<PopupProps>][] = [
  ['its clampHeight', (limit) => ({ clampHeight: true, [SIZES[limit]]: true })],
  ['a max-height in its style', (limit) => ({ style: { maxHeight: limit } })],
  ['a max-height from a class', (limit) => ({ className: `app-limit-${limit}` })],
];

const ENGINES: [string, Engine][] = [['WebKit', 'webkit'], ['Chromium and Firefox', 'others']];

describe.each(ENGINES)('Popup: a popup taller than the room beside its trigger, in %s', (_, name) => {
  beforeEach(() => { engine = name; });

  describe('as it opens', () => {
    it('should be as tall as the room under its trigger, 4px away from it', () => {
      const { popup } = open();
      frames();
      expect(rounded(layoutBox(popup))).toEqual({ top: 336, left: 400, width: 200, height: 331 });
      expect(popup).toHaveAttribute('data-placement', 'bottom-start');
    });

    it('should be as tall as the room over its trigger when there is more of it', () => {
      trigger = { ...TRIGGER, top: 400 };
      const { popup } = open();
      frames();
      expect(rounded(layoutBox(popup))).toEqual({ top: 0, left: 400, width: 200, height: 396 });
      expect(popup).toHaveAttribute('data-placement', 'top-start');
    });

    // beside its trigger it hangs down from the trigger's top edge or stands on its bottom edge
    it.each([
      ['right', 'start', 200, { top: 200, left: 484, height: 467 }, 'right-start'],
      ['right', 'start', 400, { top: 0, left: 484, height: 432 }, 'right-end'],
      ['left', 'end', 400, { top: 0, left: 196, height: 432 }, 'left-end'],
      ['left', 'end', 200, { top: 200, left: 196, height: 467 }, 'left-start'],
    ] as const)('should be as tall as the room beside its trigger: %s, %s, the trigger at %d', (side, align, top, box, placement) => {
      ask(side, align);
      trigger = { ...TRIGGER, top };
      const { popup } = open();
      frames();
      expect(rounded(layoutBox(popup))).toEqual({ ...box, width: 200 });
      expect(popup).toHaveAttribute('data-placement', placement);
    });

    it('should keep the gap asked for, from the tip of its arrow', () => {
      gap = 12 + 7 * Math.SQRT1_2;
      const { popup } = open({ offset: 12, arrow: true });
      frames();
      expectBeside(popup);
      scrollPage(40);
      frames();
      expectBeside(popup);
    });

    it.each([
      [50, 'animationend'], [200, 'animationend'], [1000, 'animationend'],
      [50, 'animationcancel'], [200, 'animationcancel'], [1000, 'animationcancel'],
    ])('should have that box and keep a scroll from the first frame of a %dms animation on, until after its %s', (transitionDuration, event) => {
      // the box of the layout in every frame, not the smaller one that the animation draws
      const box = { top: 336, left: 400, width: 200, height: 331 };
      const { popup } = open({ noAnimation: false, transitionDuration });
      act(() => { fireEvent(popup, new Event('animationstart', { bubbles: true })); });
      expect(frame()).toEqual({ box, scrollTop: 0 });
      scrollList(60);
      const drawn = frames(transitionDuration - 32);
      expect(popup).toHaveAttribute('data-state', 'entering');
      // it ends by itself, or `data-state` moves on first and cuts it off
      if (event === 'animationend') animates = false;
      else drawn.push(...frames(48));
      act(() => { fireEvent(popup, new Event(event, { bubbles: true })); });
      drawn.push(...frames(200));
      expect(popup).toHaveAttribute('data-state', 'entered');
      drawn.forEach((shown) => expect(shown).toEqual({ box, scrollTop: 60 }));
    });

    it('should have that box in reduced motion, where the animation is over at once', () => {
      animates = false;
      const { popup } = open({ noAnimation: false });
      frames();
      expectBeside(popup);
    });
  });

  // each thing that decides its place, on its own
  const CHANGES: [string, (rerender: (props?: AppProps) => void) => void][] = [
    ['the page scrolls down', () => scrollPage(40)],
    ['the page scrolls up', () => scrollPage(-40)],
    ['the page scrolls until there is more room on the other side', () => scrollPage(-100)],
    ['a box around its trigger scrolls, as the menu of a submenu', () => {
      trigger = { ...trigger, top: 280 };
      act(() => { fireEvent.scroll(screen.getByTestId('feed')); });
    }],
    ['the page scrolls sideways', () => { trigger = { ...trigger, left: 340 }; windowEvent('scroll'); }],
    ['its trigger became taller', () => { trigger = { ...trigger, height: 48 }; windowEvent('scroll'); }],
    ['the window became taller', () => resizeWindow(1024, 707)],
    ['the window became shorter', () => resizeWindow(1024, 640)],
    ['a row was added', (rerender) => { content = 547; rerender({ text: 'Action number 1 and one more' }); }],
    ['a few rows went away', (rerender) => { content = 451; rerender({ text: 'Action number 1 and fewer' }); }],
  ];

  it.each(CHANGES)('should take the room beside its trigger and stay at its scroll position when %s, and when that is undone', (_, change) => {
    const { popup, rerender } = open();
    frames();
    scrollList(60);
    frames();
    const expectPlaced = () => {
      // beside its trigger and at that position in every frame on the way
      frames().forEach((drawn) => expect([awayFromTrigger(drawn.box).gap, drawn.scrollTop]).toEqual([4, 60]));
      expectBeside(popup);
    };
    change(rerender);
    expectPlaced();

    [trigger, content] = [TRIGGER, 515];
    setWindow(...WINDOW);
    rerender({});
    windowEvent('scroll');
    windowEvent('resize');
    expectPlaced();
    expect(rounded(layoutBox(popup))).toEqual({ top: 336, left: 400, width: 200, height: 331 });
  });

  it('should have the box for the place where the page stopped after quick steps of a scroll', () => {
    content = 1200;
    const { popup } = open();
    frames();
    scrollList(60);
    let direction = 1;
    for (const every of [16, 33, 100]) {
      for (const [step, times] of [[50, 1], [50, 3], [50, 4], [100, 1], [100, 2]]) {
        for (let i = 0; i < times; i++) {
          scrollPage(direction * step);
          frames(every);
        }
        frames();
        expectBeside(popup);
        expect(scrollTop).toBe(60);
        direction *= -1;
      }
      scrollPage(trigger.top - TRIGGER.top);
      frames();
    }
  });

  // a chip added before the trigger, a banner over it, an animation of its box, a count in its label: no scroll and
  // no resize event
  describe.each([
    ['under it', 'bottom', 'start', 300], ['under it, at its end edge', 'bottom', 'end', 300], ['over it', 'top', 'start', 400], ['beside it', 'right', 'start', 300],
  ] as const)('%s', (_, side, align, top) => {
    it.each([
      ['the layout moves', { top: -4, left: 6, width: 0 }], ['the layout makes wider', { top: 0, left: 0, width: 6 }],
    ])('should follow a trigger that %s with no event', (_, step) => {
      ask(side, align);
      trigger = { ...TRIGGER, top };
      open();
      frames();
      scrollList(60);
      frames();
      for (let i = 0; i < 10; i++) {
        trigger = { ...trigger, top: trigger.top + step.top, left: trigger.left + step.left, width: trigger.width + step.width };
        const drawn = frame();
        // 4px away, and edge on edge with it on the other axis
        const edge = side === 'right' ? drawn.box.top - trigger.top : align === 'start' ? drawn.box.left - trigger.left : rightOf(drawn.box) - rightOf(trigger);
        expect([awayFromTrigger(drawn.box).gap, edge, drawn.scrollTop]).toEqual([4, 0, 60]);
      }
    });
  });

  it.each([['bottom', 'start'], ['top', 'start'], ['right', 'start'], ['left', 'end']] as const)('should go with its trigger out of the window and come back with it: %s, %s', (side, align) => {
    ask(side, align);
    const { popup } = open();
    frames();
    for (const by of [900, -900]) {
      for (let i = 0; i < 9; i++) {
        scrollPage(by / 9);
        frames(33);
      }
      frames();
      const away = awayFromTrigger(layoutBox(popup));
      expect(away.gap).toBeCloseTo(4);
      // level with it, or up to its near edge
      expect(away.across).toBeLessThanOrEqual(0.5);

      for (let i = 0; i < 9; i++) {
        scrollPage(-by / 9);
        frames(33);
      }
      frames();
      expectBeside(popup);
    }
  });

  /** The list of a plain Popup scrolls from 20rem on (a rule of the library): the popup is 326px tall. */
  const limitItsList = () => {
    const rule = document.createElement('style');
    rule.textContent = '.vane-popup-scroll { max-height: 320px; }';
    beforeEach(() => { document.head.append(rule); });
    afterEach(() => { rule.remove(); });
  };

  // Its arrow sits near the edge that `data-placement` names, or in the middle without one. Pushed into the window
  // and still named `bottom`, a popup pointed at nothing, up to 138px beside its trigger.
  describe('centred on its trigger, with an arrow', () => {
    limitItsList();

    it.each([
      ['bottom', 300, [[10, 'bottom-start'], [400, 'bottom'], [934, 'bottom-end']]],
      ['top', 400, [[10, 'top-start'], [400, 'top'], [934, 'top-end']]],
      ['right', 400, [[20, 'right-start'], [300, 'right'], [600, 'right-end']]],
      ['left', 400, [[20, 'left-start'], [300, 'left'], [600, 'left-end']]],
    ] as const)('should name the edge that its trigger is at, once it was pushed along that into the window: %s', (side, other, spots) => {
      ask(side, 'center');
      gap = 4 + 7 * Math.SQRT1_2;
      const moveTo = (at: number) => { trigger = { ...TRIGGER, ...(side === 'bottom' || side === 'top' ? { top: other, left: at } : { top: at, left: other }) }; };
      const placeAt = (popup: HTMLElement) => {
        frames();
        expectBox(popup, centredOn(trigger, natural(popup)));
        return popup.dataset.placement;
      };
      const names = spots.map(([, name]) => name);

      const opened = spots.map(([at]) => {
        moveTo(at);
        const name = placeAt(open({ arrow: true }).popup);
        cleanup();
        return name;
      });
      expect(opened).toEqual(names);

      // and as its trigger goes from one to the next while it is open
      const { popup } = open({ arrow: true });
      const moved = spots.map(([at]) => {
        moveTo(at);
        windowEvent('scroll');
        return placeAt(popup);
      });
      expect(moved).toEqual(names);
    });
  });

  // With `matchWidth` it was placed for the width of its trigger, which it does not have when it may not be that
  // narrow or wide: it ran past the window, or its edge was not at that of its trigger.
  describe('as wide as its trigger, within limits of its own', () => {
    const rule = document.createElement('style');
    rule.textContent = '.app-at-least-128 { min-width: 128px; }';
    beforeAll(() => { document.head.append(rule); });
    afterAll(() => { rule.remove(); });
    const LIMITED: [string, Partial<PopupProps>, number, number, (readonly [Side, Align, number, number])[]][] = [
      ...([['its style', { style: { minWidth: 128 } }], ['a class', { className: 'app-at-least-128' }]] as const).map(([from, own]) => [
        `a trigger of 60px, a min-width of 128px from ${from}`, own, 60, 128, [
          // near the right edge of the window, where only the right edges can be level
          ['bottom', 'start', 948, 880], ['bottom', 'end', 948, 880], ['top', 'end', 948, 880],
          ['bottom', 'start', 400, 400], ['bottom', 'end', 400, 332],
          // the 100px beside its trigger are too little for it
          ['right', 'start', 860, 728], ['left', 'start', 104, 168], ['left', 'end', 400, 268],
        ],
      ] as (typeof LIMITED)[number]),
      ['a trigger of 300px, a max-width of 160px', { style: { maxWidth: 160 } }, 300, 160, [
        ['bottom', 'end', 400, 540], ['bottom', 'start', 400, 400], ['right', 'start', 500, 804], ['left', 'end', 400, 236],
      ]],
    ];

    it.each(LIMITED)('should be placed for the width it has: %s', (_, own, width, wide, spots) => {
      for (const [side, align, at, left] of spots) {
        ask(side, align);
        trigger = { ...TRIGGER, left: at, width };
        const { popup } = open({ matchWidth: true, ...own });
        frames();
        expectBox(popup, { left, width: wide });
        cleanup();
      }
    });

    it.each([
      ['with their right edges level', 'bottom', 'end', 500, (box: Box) => rightOf(box) - rightOf(trigger)],
      ['with their right edges level, near the edge of the window', 'bottom', 'start', 948, (box: Box) => rightOf(box) - Math.min(1024, rightOf(trigger))],
      ['beside it', 'left', 'start', 500, (box: Box) => trigger.left - 4 - rightOf(box)],
    ] as const)('should follow a trigger that gets wider and narrower, %s', (_, side, align, left, apart) => {
      ask(side, align);
      trigger = { ...TRIGGER, left, width: 60 };
      open({ matchWidth: true, style: { minWidth: 128 } });
      frames();
      scrollList(60);
      frames();
      for (const width of [70, 60, ...(left === 500 ? [200, 100, 140, 60] : [])]) {
        trigger = { ...trigger, width };
        // it may take a few frames to get there, and stays there from then on
        const drawn = frames(160).slice(4);
        drawn.forEach(({ box, scrollTop: at }) => expect([box.width, Math.round(apart(box)), at]).toEqual([Math.max(128, width), 0, 60]));
      }
    });
  });

  // Longer rows arrive while it is open, or a filter leaves the short ones. A width of its own stays.
  describe('as wide as its content', () => {
    const rule = document.createElement('style');
    rule.textContent = '.app-w-260 { width: 260px; } .app-min-w-240 { min-width: 240px; } .app-max-w-160 { max-width: 160px; }';
    beforeAll(() => { document.head.append(rule); });
    afterAll(() => { rule.remove(); });
    const contentTakes = (width: number, rerender: () => void) => {
      contentWidth = width;
      rerender();
      frames();
    };

    it.each([['bottom', 'start'], ['bottom', 'end'], ['top', 'center'], ['right', 'start'], ['left', 'end']] as const)('should get narrower and wider with it, beside its trigger, and no wider than the window: %s, %s', (side, align) => {
      ask(side, align);
      trigger = { ...TRIGGER, top: side === 'top' ? 400 : 300 };
      content = 900;
      const { popup, rerender } = open();
      frames();
      for (const width of [120, 200, 380, 160]) {
        contentTakes(width, rerender);
        expectBeside(popup);
      }
      contentTakes(2000, rerender);
      const box = layoutBox(popup);
      expect(box.left).toBeGreaterThanOrEqual(-0.5);
      expect(rightOf(box)).toBeLessThanOrEqual(1024.5);
    });

    it.each([
      ['a width', [{ style: { width: 260 } }, { className: 'app-w-260' }], () => 260],
      ['a min-width', [{ style: { minWidth: 240 } }, { className: 'app-min-w-240' }], (width: number) => Math.max(width, 240)],
      ['a max-width', [{ style: { maxWidth: 160 } }, { className: 'app-max-w-160' }], (width: number) => Math.min(width, 160)],
    ] as [string, Partial<PopupProps>[], (width: number) => number][])('should keep %s of its own as its content gets narrower and wider', (_, given, widthFor) => {
      for (const align of ['start', 'end', 'center'] as const) {
        ask('bottom', align);
        for (const own of given) {
          contentWidth = WIDTH;
          const { popup, rerender } = open(own);
          frames();
          expectBeside(popup, Infinity, widthFor(WIDTH));
          for (const width of [120, 300]) {
            contentTakes(width, rerender);
            expectBeside(popup, Infinity, widthFor(width));
          }
          cleanup();
        }
      }
    });
  });

  // It kept the width it had and lay over its trigger.
  it('should be as wide as the roomier side beside its trigger while neither side has room for the width it had, unless a width of its own does not let it', () => {
    content = 900;
    contentWidth = 380;
    const goTo = ([left, width]: number[]) => {
      trigger = { ...TRIGGER, left };
      if (width === window.innerWidth) windowEvent('scroll');
      else resizeWindow(width, 667);
      frames();
    };
    const opensAt = [400, 1024];
    // its trigger's left edge and the width of the window: the roomier side has 366, 336, 396, 316, 840 and 540px
    const stops = [[250, 700], [340, 700], [400, 700], [100, 500], [100, 1024], opensAt];
    for (const [side, align] of [['right', 'start'], ['left', 'end'], ['right', 'center']] as const) {
      ask(side, align);
      const { popup } = open();
      frames();
      scrollList(100);
      for (const stop of stops) {
        goTo(stop);
        const room = Math.max(trigger.left, window.innerWidth - rightOf(trigger)) - gap;
        const { placement, ...box } = beside(trigger, natural(popup), gap, Math.min(380, room));
        expectBox(popup, box);
        // (a centred one that fills the window is named by an edge as well)
        expect(popup.dataset.placement!.split('-')[0]).toBe(placement.split('-')[0]);
        expect(scrollTop).toBe(100);
      }
      cleanup();
      for (const style of [{ width: 380 }, { minWidth: 380 }]) {
        const { popup: own } = open({ style });
        frames();
        goTo(stops[0]);
        const box = layoutBox(own);
        expect(box.width).toBe(380);
        expect(box.left).toBeGreaterThanOrEqual(-0.5);
        expect(rightOf(box)).toBeLessThanOrEqual(700.5);
        cleanup();
        goTo(opensAt);
      }
    }
  });

  // A row of filters that scrolls sideways on a phone has a trigger that the edge of the window cuts: the popup went
  // off the window with it, most of it out of sight.
  describe('whose trigger is cut by the edge of the window, or out of it', () => {
    /** Moves the trigger there and lets the popup come to rest. */
    const moveTo = (place: Partial<Box>) => {
      trigger = { ...trigger, ...place };
      windowEvent('scroll');
      frames();
    };

    describe.each([['bottom', 300], ['top', 400]] as const)('%s', (side, top) => {
      it.each(['start', 'end', 'center'] as const)('should be inside the window while any of its trigger is, and reach out to the near edge of one that is not: %s', (align) => {
        ask(side, align);
        trigger = { ...TRIGGER, top, left: 984 };
        const { popup } = open();
        frames();
        expectBox(popup, { left: 824 });
        // out of the window, a little and far, and back
        for (const [left, itsLeft] of [[1020, 824], [1024, 824], [1030, 830], [1300, 1100], [1030, 830], [1020, 824], [984, 824]]) {
          moveTo({ left });
          expectBox(popup, { left: itsLeft });
        }
        for (const [left, itsLeft] of [[-40, 0], [-76, 0], [-80, 0], [-86, -6], [-300, -220], [-86, -6], [-76, 0], [-40, 0]]) {
          moveTo({ left });
          expectBox(popup, { left: itsLeft });
        }
      });
    });

    describe.each(['right', 'left'] as const)('%s', (side) => {
      describe('with a list that has a limit', () => {
        limitItsList();
        it.each(['start', 'end', 'center'] as const)('should be inside the window while any of its trigger is, and reach out to the near edge of one that is not: %s', (align) => {
          ask(side, align);
          trigger = { ...TRIGGER, top: -20 };
          const { popup } = open();
          frames();
          expectBox(popup, { top: 0, height: 326 });
          for (const [top, itsTop] of [[-28, 0], [-32, 0], [-38, -6], [-300, -268], [-38, -6], [-28, 0]]) {
            moveTo({ top });
            expectBox(popup, { top: itsTop, height: 326 });
          }
          for (const [top, itsBottom] of [[650, 667], [663, 667], [667, 667], [673, 673], [900, 900], [673, 673], [650, 667]]) {
            moveTo({ top });
            expectBox(popup, { top: itsBottom - 326, height: 326 });
          }
        });
      });

      it.each(['start', 'end', 'center'] as const)('should be as tall as the window, not as the part of its trigger outside it and the window: %s', (align) => {
        ask(side, align);
        content = 1200;
        trigger = { ...TRIGGER, top: -20 };
        const { popup } = open();
        frames();
        expectBox(popup, { top: 0, height: 667 });
        for (const top of [650, -20]) {
          moveTo({ top });
          expectBox(popup, { top: 0, height: 667 });
        }
      });
    });
  });

  it('should have all its height while its content fits, and the room when there is more of it', () => {
    content = 120;
    const { popup, rerender } = open();
    frames();
    for (const [rows, text] of [[700, 'Forty actions'], [60, 'One action'], [515, 'Thirty actions'], [120, 'Three actions']] as const) {
      content = rows;
      rerender({ text });
      frames();
      expectBeside(popup);
    }
  });

  it('should have all its height while the window has room for it, and the room when it has less', () => {
    setWindow(1024, 900);
    const { popup } = open();
    frames();
    for (const height of [667, 1200, 500, 900]) {
      resizeWindow(1024, height);
      frames();
      expectBeside(popup);
    }
  });

  describe('with a height limit of its own', () => {
    // under the uncapped option such a list still scrolls, but not as far: the last rows went out of view
    it.each(OWN_LIMITS)('should be as tall as the room when that is less than %s, and keep the end of its list in view', (_, limit) => {
      const { popup } = open({ noAnimation: false, ...limit(400) });
      frames(16);
      const end = content - (331 - FRAME);
      scrollList(end);
      frames(400);
      expectBeside(popup, 400);
      expect(rounded(layoutBox(popup)).height).toBe(331);
      expect(scrollTop).toBe(end);

      scrollPage(-10);
      frames();
      expectBeside(popup, 400);
      expect(scrollTop).toBe(end);
    });

    it.each(OWN_LIMITS)('should be as tall as the smaller of the room and %s as the window grows and shrinks', (_, limit) => {
      const { popup } = open(limit(400));
      frames();
      scrollList(60);
      const heights = [900, 667, 760, 640].map((height) => {
        resizeWindow(1024, height);
        frames();
        expectBeside(popup, 400);
        expect(scrollTop).toBe(60);
        return layoutBox(popup).height;
      });
      expect(heights).toEqual([400, 331, 400, 304]);
    });

    it.each(OWN_LIMITS)('should take %s that is set, changed or taken away while it is open', (_, limit) => {
      for (const [top, room] of [[300, 331], [400, 396]]) {
        trigger = { ...TRIGGER, top };
        const { popup, rerender } = open();
        frames();
        const heights = ([200, 260, null, 400, 200, null] as const).map((own) => {
          rerender(own ? limit(own) : {});
          frames();
          expectBeside(popup, own ?? Infinity);
          return layoutBox(popup).height;
        });
        expect(heights).toEqual([200, 260, room, room, 200, room]);
        cleanup();
      }
    });

    // the list of a plain Popup has a limit of its own too (20rem, a rule of the library)
    it('should be no taller than the limit of its list, and shorter where the room is less', () => {
      const rule = document.createElement('style');
      rule.textContent = '.vane-popup-scroll { max-height: 320px; }';
      document.head.append(rule);
      try {
        const { popup } = open();
        frames();
        const heights = [0, 10, -80, 70].map((by) => {
          scrollPage(-by);
          frames();
          expectBeside(popup);
          return layoutBox(popup).height;
        });
        expect(heights).toEqual([326, 321, 326, 326]);
      } finally {
        rule.remove();
      }
    });
  });

  // A write to the scrollTop of the list, or a list made taller for a moment to measure it, ends a smooth scroll
  // or a turn of the wheel that is under way: the last items stayed out of view.
  const PASSES: [string, (rerender: (props?: AppProps) => void) => void][] = [
    ['the page scrolls and its trigger stays, as in a fixed header', () => windowEvent('scroll')],
    ['another box on the page scrolls', () => act(() => { fireEvent.scroll(screen.getByTestId('feed')); })],
    ['an app sends a resize and the window is as large as before', () => windowEvent('resize')],
    ['a row changes and its content is as tall as before', (rerender) => rerender({ text: 'Action number 2' })],
  ];
  it.each([
    ...PASSES,
    ['the page scrolls and leaves it less room', () => scrollPage(-2)],
    ['the window gets shorter', () => resizeWindow(1024, window.innerHeight - 5)],
  ] as typeof PASSES)('should let a scroll of its list that is under way run to its end while %s', (_, happens) => {
    const { rerender } = open();
    frames();
    glide(180);
    for (let i = 0; i < 3; i++) {
      happens(rerender);
      frame();
    }
    frames();
    expect(scrollTop).toBe(180);
  });

  it('should let a scroll that starts as it opens run to its end', () => {
    open({ noAnimation: false });
    frames(16);
    glide(180);
    frames(48);
    act(() => { fireEvent(popupNow()!, new Event('animationcancel', { bubbles: true })); });
    frames(400);
    expect(scrollTop).toBe(180);
  });

  it('should measure, write and render nothing at rest, nor for a scroll of its own list', () => {
    open({ noAnimation: false });
    frames(400);
    expect(workDuring(() => frames(200))).toEqual({ reads: 0, styles: 0, renders: 0 });
    scrollPage(40);
    frames();
    expect(workDuring(() => frames(200))).toEqual({ reads: 0, styles: 0, renders: 0 });
    expect(workDuring(() => { scrollList(60); frames(); scrollList(90); frames(); })).toEqual({ reads: 0, styles: 0, renders: 0 });
  });

  it.each(PASSES.slice(0, 3))('should write and render nothing when %s', (_, happens) => {
    const { popup, rerender } = open();
    frames();
    const work = workDuring(() => {
      for (let i = 0; i < 3; i++) {
        happens(rerender);
        frames(50);
      }
    });
    expect({ styles: work.styles, renders: work.renders }).toEqual({ styles: 0, renders: 0 });
    expectBeside(popup);
  });
});

// WebKit takes the place of a trigger inside a fixed box (a fixed header, a Modal, a menu) one page scroll too
// high, for a popup that it places and for one tied to the trigger alike: a long menu lay over its trigger.
describe('Popup: a long popup whose trigger is in a fixed box, in WebKit', () => {
  const scrollTo = (scrollY: number) => {
    define({ scrollY });
    windowEvent('scroll');
  };
  beforeEach(() => {
    inFixedBox = true;
    content = 1200;
  });

  it.each([
    ['bottom', 14], ['bottom', 25], ['top', 14], ['bottom', 400], ['right', 200], ['left', 400],
  ] as const)('should be beside its trigger on a scrolled page: %s, the trigger at %d', (side, top) => {
    ask(side, 'start');
    trigger = { ...TRIGGER, top };
    for (const scrollY of [3, 10, 20, 40, 60, 100, 300, 1200]) {
      define({ scrollY });
      const { popup } = open();
      frames();
      expectBeside(popup);
      cleanup();
    }
  });

  it.each([20, 300])('should stay beside its trigger, at its scroll position, when the page scrolls by %dpx while it is open', (by) => {
    const { popup } = open();
    frames();
    scrollList(60);
    for (const scrollY of [by, 2 * by, 0, by]) {
      scrollTo(scrollY);
      frames();
      expectBeside(popup);
      expect(scrollTop).toBe(60);
    }
  });
});

describe('Popup: a popup that fits beside its trigger, or that only its own limit makes scroll', () => {
  it.each([['without its open animation', true], ['while it animates in', false]])('should be left to the browser, %s', (_, noAnimation) => {
    content = 120;
    const { popup } = open({ noAnimation });
    for (const ms of [32, 400]) {
      frames(ms);
      expect(isLeftToTheBrowser(popup)).toBe(true);
      expectBeside(popup);
    }
    scrollPage(40);
    frames();
    expect(isLeftToTheBrowser(popup)).toBe(true);
  });

  it.each(OWN_LIMITS)('should be left to the browser when it is as tall as %s', (_, limit) => {
    const { popup } = open({ noAnimation: false, ...limit(200) });
    for (const ms of [32, 400]) {
      frames(ms);
      expect(isLeftToTheBrowser(popup)).toBe(true);
      expect(layoutBox(popup).height).toBe(200);
    }
  });

  it('should be left to the browser the next time it opens, when it fits by then', () => {
    const { rerender } = open();
    frames();
    rerender({ open: false });
    frames();
    content = 120;
    rerender({ text: 'Three actions' });
    frames();
    expect(isLeftToTheBrowser(popupNow()!)).toBe(true);
    expectBeside(popupNow()!);
  });
});

// An app tells the charts on the page to measure themselves again by sending `resize` (or `scroll`) to the
// window from an effect, after it has changed the layout. React cannot render in the middle of an effect: a
// popup that measured and rendered there logged an error ("flushSync was called from inside a lifecycle
// method"), which the check after each test catches.
describe('Popup: an app that sends the window an event from an effect', () => {
  type Remeasure = { type: 'resize' | 'scroll'; layout: boolean; when: unknown };
  /** The app's own component: it sends the event each time `when` changes to something. */
  function Remeasures({ type, layout, when }: Remeasure) {
    const send = () => { if (when) window.dispatchEvent(new Event(type)); };
    useEffect(() => { if (!layout) send(); }, [when]);
    useLayoutEffect(() => { if (layout) send(); }, [when]);
    return null;
  }
  const EFFECTS = (['resize', 'scroll'] as const).flatMap((type) => [
    [type, 'useEffect', { type, layout: false }], [type, 'useLayoutEffect', { type, layout: true }],
  ] as const);

  describe.each(EFFECTS)('%s from %s', (_type, _hook, how) => {
    // before the popup in the page, after it, and among the popup's own content: effects run in that order
    const app = (when: unknown, props: AppProps = {}) => (
      <>
        <Remeasures {...how} when={when} />
        <App {...props}><Remeasures {...how} when={when} /></App>
        <Remeasures {...how} when={when} />
      </>
    );

    it('should place an open popup again and keep its scroll position', () => {
      const { rerender } = render(app(null));
      const popup = screen.getByTestId('popup');
      frames();
      scrollList(60);
      frames();
      // a panel over the trigger closed in this commit, and then nothing moved any more
      trigger = { ...TRIGGER, top: 260 };
      for (const when of ['closed', 'again', 'and again']) {
        rerender(app(when));
        frames();
        expectBeside(popup);
        expect(scrollTop).toBe(60);
      }
    });

    it.each([['without its open animation', true], ['with its open animation', false]])('should place a popup that opens in the same commit, %s', (_, noAnimation) => {
      const { rerender } = render(app(null, { open: false, noAnimation }));
      expect(popupNow()).toBeNull();
      rerender(app('open', { open: true, noAnimation }));
      frames(16);
      scrollList(60);
      frames(400);
      expectBeside(popupNow()!);
      expect(scrollTop).toBe(60);
    });

    it('should leave nothing running when the popup closes in that commit', () => {
      const { rerender } = render(app(null));
      frames(400);
      rerender(app('closed', { open: false }));
      frames(400);
      expect(popupNow()).toBeNull();
      expect(jest.getTimerCount()).toBe(0);
    });
  });
});

// StrictMode runs every effect twice and renders twice, on mount: what a popup keeps in a ref must survive that
it('should place a long popup, keep its scroll position and leave nothing running in StrictMode', () => {
  const app = (props: AppProps = {}) => <StrictMode><App noAnimation={false} {...props} /></StrictMode>;
  const { rerender } = render(app({ open: false }));
  for (const top of [300, 400]) {
    trigger = { ...TRIGGER, top };
    rerender(app());
    frames(16);
    scrollList(60);
    frames(400);
    expectBeside(popupNow()!);
    scrollPage(40);
    frames();
    expectBeside(popupNow()!);
    expect(scrollTop).toBe(60);
    rerender(app({ open: false }));
    frames(400);
    expect(popupNow()).toBeNull();
    expect(jest.getTimerCount()).toBe(0);
  }
});

it.each([['during its open animation', 32], ['once it is open', 400]])('should leave nothing running when a long popup closes %s', (_, openFor) => {
  const { rerender } = open({ noAnimation: false });
  frames(openFor);
  rerender({ noAnimation: false, open: false });
  frames(400);
  expect(popupNow()).toBeNull();
  expect(jest.getTimerCount()).toBe(0);

  const before = reads;
  windowEvent('scroll');
  windowEvent('resize');
  frames();
  expect(reads).toBe(before);
});
