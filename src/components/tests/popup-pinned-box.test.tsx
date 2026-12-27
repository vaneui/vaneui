import '@testing-library/jest-dom';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Popup, Text, ThemeProvider, defaultTheme, type PopupProps } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A popup taller than the room on both sides of its anchor takes a capped @position-try option and
// scrolls inside. WebKit runs the options again from the first, uncapped one on every style change
// inside the popup (an item's hover or focus, the scroll fade), so the scroll box stopped
// overflowing and lost its scroll position: a long menu jumped back to its top and End focused an
// item out of view. From the first frames on, also while the open animation runs, a capped popup
// keeps the box the browser gave it, with no options left to run, and it is placed again when the
// page scrolls, the window resizes or its content changes size, with its scroll position kept.
// The browser side of this is in e2e/popup-edges.spec.ts ("A popup that scrolls inside").
// jsdom has no CSS.supports and no layout: the anchor path is switched on for this file (the check is
// made once and remembered) and the engine below stands in for the layout.

const originalCSS = (globalThis as { CSS?: unknown }).CSS;
const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
(globalThis as { CSS?: unknown }).CSS = { supports: () => true };
afterAll(() => {
  (globalThis as { CSS?: unknown }).CSS = originalCSS;
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = originalResizeObserver;
});

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

type Box = { top: number; left: number; width: number; height: number };
const rect = ({ top, left, width, height }: Box) =>
  ({ top, left, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;

const anchorBox = { top: 300, left: 100, width: 80, height: 32 };
// under the anchor, as tall as the room left below it (a 667px screen), 4px away
const placedBox = { top: 336, left: 100, width: 200, height: 331 };
// the popup's border and padding, above and below its scroll box
const FRAME = 6;

/* The engine: WebKit, as far as these tests need it.
   - `boxes` holds the layout boxes, the popup's being the one the browser places it in. A popup whose
     own style gives it a place and a size is there instead.
   - The open animation runs while `data-state` is `entering` and is gone when that changes, finished
     or not, as in rules.css. It draws the popup at 95% around its centre: its bounding box shows
     that, its layout sizes (offsetWidth, the computed width) do not.
   - The first layout after a style change runs the position options from the first one, where the
     popup is as tall as its content unless a max-height of its own (or its scroll box's) caps it. The scroll box
     then has less to scroll, or nothing, and its scrollTop is cut to that. Any read of a box or of
     scrollTop makes that layout, and so does every frame. A scroll of the list is a style change of
     its own (the scroll fade). */
let boxes: Record<string, Box> = {};
let contentHeight = 515;
let animation: 'running' | 'finished' | 'none' = 'running';
let scrollTop = 0;
let laidOut: string | null = null;
let observers: { callback: () => void; targets: Set<Element> }[] = [];

const popupNow = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const computedStyle = window.getComputedStyle.bind(window);
const isScrollBox = (el: Element) => el.classList.contains('vane-popup-scroll');
const px = (value: string) => (value.endsWith('px') ? parseFloat(value) : NaN);
const styleBox = ({ style }: HTMLElement): Box =>
  ({ top: px(style.top), left: px(style.left), width: px(style.width), height: px(style.height) });
const layoutBox = (popup: HTMLElement): Box => {
  const own = styleBox(popup);
  return Object.values(own).some(Number.isNaN) ? boxes.popup : own;
};
const isAnimating = (popup: HTMLElement) => animation === 'running' && popup.dataset.state === 'entering';

function layOut() {
  const popup = popupNow();
  const box = popup?.querySelector<HTMLElement>('.vane-popup-scroll');
  if (!popup || !box) return;
  const style = popup.style.cssText + box.style.cssText;
  if (style === laidOut) return;
  laidOut = style;
  const caps = [px(popup.style.height) - FRAME, px(computedStyle(popup).maxHeight) - FRAME, px(box.style.height), px(box.style.maxHeight)];
  const tallest = Math.min(contentHeight, ...caps.filter((cap) => !Number.isNaN(cap)));
  scrollTop = Math.min(scrollTop, contentHeight - tallest);
}

/** Lets `ms` go by, drawing a frame every 16ms. */
const frames = (ms = 50) => {
  for (let at = 0; at < ms; at += 16) {
    act(() => { jest.advanceTimersByTime(16); });
    laidOut = null;
    layOut();
  }
};

const spies: jest.SpyInstance[] = [];
let errorSpy: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  boxes = { anchor: anchorBox, popup: placedBox };
  contentHeight = 515;
  animation = 'running';
  scrollTop = 0;
  laidOut = null;
  observers = [];
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
    private readonly observer: { callback: () => void; targets: Set<Element> };
    constructor(callback: () => void) {
      this.observer = { callback, targets: new Set() };
      observers.push(this.observer);
    }
    observe(el: Element) { this.observer.targets.add(el); }
    unobserve(el: Element) { this.observer.targets.delete(el); }
    disconnect() { this.observer.targets.clear(); }
  };

  spies.push(jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    layOut();
    const id = this.getAttribute('data-testid') ?? '';
    if (id !== 'popup') return rect(boxes[id] ?? { top: 0, left: 0, width: 0, height: 0 });
    const { top, left, width, height } = layoutBox(this);
    const scale = isAnimating(this) ? 0.95 : 1;
    return rect({ top: top + (height * (1 - scale)) / 2, left: left + (width * (1 - scale)) / 2, width: width * scale, height: height * scale });
  }));
  const layoutSizes = { offsetTop: 'top', offsetLeft: 'left', offsetWidth: 'width', offsetHeight: 'height' } as const;
  for (const [property, side] of Object.entries(layoutSizes) as [keyof typeof layoutSizes, keyof Box][]) {
    spies.push(jest.spyOn(HTMLElement.prototype, property, 'get').mockImplementation(function (this: HTMLElement) {
      layOut();
      return this === popupNow() ? layoutBox(this)[side] : 0;
    }));
  }
  spies.push(jest.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
    const style = computedStyle(el, pseudo);
    if (el !== popupNow()) return style;
    layOut();
    const { width, height } = layoutBox(el as HTMLElement);
    style.setProperty('width', `${width}px`);
    style.setProperty('height', `${height}px`);
    style.setProperty('transform', isAnimating(el as HTMLElement) ? 'matrix(0.95, 0, 0, 0.95, 0, 0)' : 'none');
    return style;
  }));
  // the popup's scroll box holds content taller than itself
  const scrollBoxHeight = () => layoutBox(popupNow()!).height - FRAME;
  spies.push(jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
    layOut();
    return isScrollBox(this) ? Math.max(contentHeight, scrollBoxHeight()) : 0;
  }));
  spies.push(jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    layOut();
    return isScrollBox(this) ? scrollBoxHeight() : 0;
  }));
  spies.push(jest.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    layOut();
    return isScrollBox(this) ? scrollTop : 0;
  }));
  spies.push(jest.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, value: number) {
    layOut();
    if (!isScrollBox(this)) return;
    scrollTop = Math.max(0, Math.min(value, contentHeight - scrollBoxHeight()));
    laidOut = null;
  }));
  Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
    configurable: true,
    value(this: HTMLElement) {
      if (this !== popupNow() || this.dataset.state !== 'entering' || animation === 'none') return [];
      return [{ playState: animation, finished: animation === 'finished' ? Promise.resolve() : new Promise(() => {}) }];
    },
  });
});

afterEach(() => {
  spies.splice(0).forEach((spy) => spy.mockRestore());
  delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
  jest.useRealTimers();
  // The popup is let go and held again in the middle of a scroll or a resize: React warns in the
  // console when such an update is made in the wrong place (flushSync in an effect). None may come
  // from any test here: they open, scroll, resize and close it.
  const logged = errorSpy.mock.calls.map(([message]) => String(message));
  errorSpy.mockRestore();
  expect(logged).toEqual([]);
});

function Anchored({ text = 'Action number 1', children, ...props }: { text?: string } & Partial<PopupProps>) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} data-testid="anchor">Actions</button>
      <Popup anchorRef={anchorRef} open placeBottomStart noAnimation aria-label="Actions" data-testid="popup" {...props}>
        <Text data-testid="text">{text}</Text>
        {children}
      </Popup>
    </>
  );
}

// A height limit of a popup's own, given in each of the three ways. jsdom has no stylesheet of the
// library, so the class of `clampHeight` gets its rule here, as a class of an app's does.
const OWN_LIMIT = 400;
const OWN_LIMITS: [string, Partial<PopupProps>][] = [
  ['its clampHeight', { clampHeight: true }],
  ['a max-height in its style', { style: { maxHeight: OWN_LIMIT } }],
  ['a max-height from a class', { className: 'app-limit' }],
];
const limitRules = document.createElement('style');
limitRules.textContent = `.max-h-\\(--max-height\\), .app-limit { max-height: ${OWN_LIMIT}px; }`;
beforeAll(() => { document.head.append(limitRules); });
afterAll(() => { limitRules.remove(); });

const isPinned = (popup: HTMLElement) => popup.style.getPropertyValue('position-try-fallbacks') === 'none';
const scrollBoxOf = (popup: HTMLElement) => popup.querySelector<HTMLElement>('.vane-popup-scroll')!;
const animationEvent = (type: string) => act(() => { fireEvent(popupNow()!, new Event(type, { bubbles: true })); });

/** The popup is held in this box: fixed to the screen, with no position options left to run. */
function expectHeldIn(popup: HTMLElement, box: Box) {
  expect(isPinned(popup)).toBe(true);
  expect(popup.style.getPropertyValue('position-area')).toBe('none');
  expect(popup.style.position).toBe('fixed');
  expect(styleBox(popup)).toEqual(box);
}

/** The content of the scroll box took another size, which its observers hear of. */
const contentResized = () => {
  const text = screen.getByTestId('text');
  const grew = (el: Element) => el.contains(text) && el.closest('.vane-popup-scroll') !== null && !isScrollBox(el);
  act(() => { observers.filter(({ targets }) => Array.from(targets).some(grew)).forEach(({ callback }) => callback()); });
};

/** Someone scrolls the popup's own list. */
const scrollList = (popup: HTMLElement, to: number) => act(() => {
  scrollBoxOf(popup).scrollTop = to;
  fireEvent.scroll(scrollBoxOf(popup));
});

describe('Popup: a capped popup keeps the box the browser gave it', () => {
  it('should hold a popup that scrolls inside at the place and size it was given', () => {
    render(wrap(<Anchored />));
    frames();
    expectHeldIn(screen.getByTestId('popup'), placedBox);
  });

  it('should keep the box while its own content scrolls', () => {
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    frames();
    expect(isPinned(popup)).toBe(true);

    scrollList(popup, 60);
    frames();

    expectHeldIn(popup, placedBox);
  });

  it('should let the browser place it again when the page scrolls or the window resizes', () => {
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    frames();
    expectHeldIn(popup, placedBox);

    // the anchor moved with the page: the browser puts the popup under it again, with more room there
    const higher = { ...placedBox, top: 236, height: 431 };
    boxes = { anchor: { ...anchorBox, top: 200 }, popup: higher };
    act(() => { fireEvent.scroll(window); });
    frames();
    expectHeldIn(popup, higher);

    // a shorter window leaves less room under it
    const shorter = { ...higher, height: 400 };
    boxes.popup = shorter;
    act(() => { fireEvent(window, new Event('resize')); });
    frames();
    expectHeldIn(popup, shorter);
  });

  it('should let go of a popup whose content shrinks until it fits', () => {
    const { rerender } = render(wrap(<Anchored text="Thirty actions" />));
    const popup = screen.getByTestId('popup');
    frames();
    expect(isPinned(popup)).toBe(true);

    contentHeight = 120;
    boxes.popup = { ...placedBox, height: 120 + FRAME };
    rerender(wrap(<Anchored text="Three actions" />));
    contentResized();
    frames();

    expect(isPinned(popup)).toBe(false);
  });

  describe.each([['without its open animation', true], ['while it animates in', false]])('%s', (_, noAnimation) => {
    const throughOpening = () => {
      frames(32);
      expect(isPinned(screen.getByTestId('popup'))).toBe(false);
      frames(400);
      expect(isPinned(screen.getByTestId('popup'))).toBe(false);
    };

    it('should leave a popup whose content fits to the browser', () => {
      contentHeight = 120;
      boxes.popup = { ...placedBox, height: 120 + FRAME };
      render(wrap(<Anchored noAnimation={noAnimation} />));
      throughOpening();
    });

    it('should leave a popup with a max-height of its own to the browser', () => {
      boxes.popup = { ...placedBox, height: 200 };
      render(wrap(<Anchored noAnimation={noAnimation} style={{ maxHeight: 200 }} />));
      throughOpening();
    });

    it.each(OWN_LIMITS)('should leave a popup that is as tall as %s to the browser', (_, limit) => {
      boxes.popup = { ...placedBox, height: OWN_LIMIT };
      render(wrap(<Anchored noAnimation={noAnimation} {...limit} />));
      throughOpening();
    });

    // the room is less than its own limit, so it is the room that makes the list scroll
    it.each(OWN_LIMITS)('should hold a popup that the room makes shorter than %s', (_, limit) => {
      render(wrap(<Anchored noAnimation={noAnimation} {...limit} />));
      frames(32);
      expectHeldIn(screen.getByTestId('popup'), placedBox);
      frames(400);
      expectHeldIn(screen.getByTestId('popup'), placedBox);
    });
  });

  // under the uncapped option such a list still scrolls, but not as far: the last rows went out of view
  it.each(OWN_LIMITS)('should keep the end of the list in view when the room makes it shorter than %s', (_, limit) => {
    render(wrap(<Anchored noAnimation={false} {...limit} />));
    const popup = screen.getByTestId('popup');
    frames(32);
    const end = contentHeight - (placedBox.height - FRAME);
    scrollList(popup, end);
    frames();
    expect(scrollBoxOf(popup).scrollTop).toBe(end);
    frames(400);
    expect(popup).toHaveAttribute('data-state', 'entered');
    expect(scrollBoxOf(popup).scrollTop).toBe(end);
  });

  it.each(OWN_LIMITS)('should let go of it when the room grows past %s, and hold it when it shrinks again', (_, limit) => {
    render(wrap(<Anchored {...limit} />));
    const popup = screen.getByTestId('popup');
    frames();
    scrollList(popup, 60);
    frames();

    boxes.popup = { ...placedBox, height: OWN_LIMIT };
    act(() => { fireEvent(window, new Event('resize')); });
    frames();
    expect(isPinned(popup)).toBe(false);
    expect(scrollBoxOf(popup).scrollTop).toBe(60);

    const shorter = { ...placedBox, height: 300 };
    boxes.popup = shorter;
    act(() => { fireEvent(window, new Event('resize')); });
    frames();
    expectHeldIn(popup, shorter);
    expect(scrollBoxOf(popup).scrollTop).toBe(60);
  });
});

// The box was not taken while the open animation ran, and again on its animationend. The timer that
// moves `data-state` on takes the animation away first more often than not: WebKit and Chromium then
// send an animationcancel, and the popup was never held.
describe('Popup: a capped popup while it opens', () => {
  /** Opens the popup and draws the first two frames, in which its animation starts. */
  const openAnimated = (transitionDuration = 200) => {
    render(wrap(<Anchored noAnimation={false} transitionDuration={transitionDuration} />));
    frames(16);
    animationEvent('animationstart');
    frames(16);
    const popup = screen.getByTestId('popup');
    expect(popup).toHaveAttribute('data-state', 'entering');
    return popup;
  };
  const cutOff = (popup: HTMLElement, transitionDuration = 200) => {
    frames(transitionDuration);
    expect(popup).toHaveAttribute('data-state', 'entered');
    animationEvent('animationcancel');
    frames();
  };

  it.each([50, 200, 1000])('should hold its layout box, not the smaller one a %dms animation draws, while that runs', (transitionDuration) => {
    const popup = openAnimated(transitionDuration);
    expectHeldIn(popup, placedBox);
    frames(transitionDuration - 48);
    expectHeldIn(popup, placedBox);
  });

  it.each([50, 200, 1000])('should be held after a %dms animation that was cut off without an animationend', (transitionDuration) => {
    const popup = openAnimated(transitionDuration);
    cutOff(popup, transitionDuration);
    expectHeldIn(popup, placedBox);
  });

  it('should be held in reduced motion, where the animation is over at once', () => {
    animation = 'finished';
    const popup = openAnimated();
    expectHeldIn(popup, placedBox);
  });

  it('should keep a scroll made during the animation when the animation ends', () => {
    const popup = openAnimated();
    scrollList(popup, 60);
    frames(128);
    animation = 'finished';
    animationEvent('animationend');
    frames(100);
    expect(popup).toHaveAttribute('data-state', 'entered');
    expect(scrollBoxOf(popup).scrollTop).toBe(60);
    expectHeldIn(popup, placedBox);
  });

  it('should keep a scroll made during the animation when the animation is cut off', () => {
    const popup = openAnimated();
    scrollList(popup, 60);
    cutOff(popup);
    expect(scrollBoxOf(popup).scrollTop).toBe(60);
    expectHeldIn(popup, placedBox);
  });
});

describe('Popup: a capped popup keeps its scroll position when it is placed again', () => {
  const next = { ...placedBox, top: 296, height: 371 };
  let rerender: ReturnType<typeof render>['rerender'];

  const changes: [string, () => void][] = [
    ['the page scrolls', () => {
      boxes = { anchor: { ...anchorBox, top: 260 }, popup: next };
      act(() => { fireEvent.scroll(window); });
    }],
    ['the window resizes', () => {
      boxes.popup = next;
      act(() => { fireEvent(window, new Event('resize')); });
    }],
    ['its content grows', () => {
      contentHeight = 700;
      boxes.popup = next;
      rerender(wrap(<Anchored text="Action number 1 and one more" />));
      contentResized();
    }],
  ];

  const openAndScroll = () => {
    ({ rerender } = render(wrap(<Anchored />)));
    const popup = screen.getByTestId('popup');
    frames();
    scrollList(popup, 60);
    frames();
    expectHeldIn(popup, placedBox);
    expect(scrollBoxOf(popup).scrollTop).toBe(60);
    return popup;
  };

  it.each(changes)('should keep it when %s', (_, change) => {
    const popup = openAndScroll();
    change();
    frames();
    expectHeldIn(popup, next);
    expect(scrollBoxOf(popup).scrollTop).toBe(60);
  });

  // with a limit of its own the uncapped option still leaves something to scroll, so the end of the list
  // is what gets lost
  it.each(changes)('should keep it at the end of a list with a limit of its own when %s', (_, change) => {
    const limit = { style: { maxHeight: OWN_LIMIT } };
    ({ rerender } = render(wrap(<Anchored {...limit} />)));
    const popup = screen.getByTestId('popup');
    frames();
    const end = contentHeight - (next.height - FRAME);
    scrollList(popup, end);
    frames();
    expectHeldIn(popup, placedBox);
    const rerenderPlain = rerender;
    rerender = () => rerenderPlain(wrap(<Anchored text="Action number 1 and one more" {...limit} />));
    change();
    frames();
    expectHeldIn(popup, next);
    expect(scrollBoxOf(popup).scrollTop).toBe(end);
  });

  // the list still coasts from a flick, or scrolls under one finger while the page moves
  it.each(changes)('should keep a scroll made in the same frame in which %s', (_, change) => {
    const popup = openAndScroll();
    change();
    scrollList(popup, 120);
    frames();
    expectHeldIn(popup, next);
    expect(scrollBoxOf(popup).scrollTop).toBe(120);
  });
});

// An app tells the charts on the page to measure themselves again by sending `resize` (or `scroll`) to the
// window from an effect, after it has changed the layout. React cannot render in the middle of an effect:
// a popup that let itself go and measured there logged an error ("flushSync was called from inside a
// lifecycle method"), which the check after each test catches.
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
  const next = { ...placedBox, top: 296, height: 371 };

  describe.each(EFFECTS)('%s from %s', (_type, _hook, how) => {
    // before the popup in the page, after it, and among the popup's own content: effects run in that order
    const app = (when: unknown, props: Partial<PopupProps> = {}) => wrap(
      <>
        <Remeasures {...how} when={when} />
        <Anchored {...props}>
          <Remeasures {...how} when={when} />
        </Anchored>
        <Remeasures {...how} when={when} />
      </>
    );

    it('should place an open popup again and keep its scroll position', () => {
      const { rerender } = render(app(null));
      const popup = screen.getByTestId('popup');
      frames();
      scrollList(popup, 60);
      frames();
      expectHeldIn(popup, placedBox);

      // a panel over the anchor closed in this commit
      boxes = { anchor: { ...anchorBox, top: 260 }, popup: next };
      rerender(app('closed'));
      frames();
      expectHeldIn(popup, next);
      expect(scrollBoxOf(popup).scrollTop).toBe(60);
      expect(popup).toHaveAttribute('data-placement', 'bottom-start');
    });

    it('should leave an open popup where it is, at its scroll position, when nothing moved', () => {
      const { rerender } = render(app(null));
      const popup = screen.getByTestId('popup');
      frames();
      scrollList(popup, 60);
      frames();
      for (const when of ['once', 'twice', 'and again']) {
        rerender(app(when));
        frames();
        expectHeldIn(popup, placedBox);
        expect(scrollBoxOf(popup).scrollTop).toBe(60);
      }
    });

    it.each([['without its open animation', true], ['with its open animation', false]])('should hold a popup that opens in the same commit, %s', (_, noAnimation) => {
      const { rerender } = render(app(null, { open: false, noAnimation }));
      expect(popupNow()).toBeNull();

      rerender(app('open', { open: true, noAnimation }));
      frames();
      const popup = screen.getByTestId('popup');
      expectHeldIn(popup, placedBox);
      scrollList(popup, 60);
      frames(400);
      expectHeldIn(popup, placedBox);
      expect(scrollBoxOf(popup).scrollTop).toBe(60);
    });

    it('should hold a popup that is open from the first render', () => {
      render(app('first'));
      frames();
      expectHeldIn(screen.getByTestId('popup'), placedBox);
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

describe('Popup: a closed popup', () => {
  it.each([['during its open animation', 32], ['once it is open', 400]])('should leave nothing running when it closes %s', (_, openFor) => {
    const { rerender } = render(wrap(<Anchored noAnimation={false} />));
    frames(openFor);
    rerender(wrap(<Anchored noAnimation={false} open={false} />));
    frames(400);
    expect(popupNow()).toBeNull();
    expect(jest.getTimerCount()).toBe(0);

    const reads = (HTMLElement.prototype.getBoundingClientRect as unknown as jest.SpyInstance).mock.calls.length;
    act(() => { fireEvent.scroll(window); });
    act(() => { fireEvent(window, new Event('resize')); });
    frames();
    expect((HTMLElement.prototype.getBoundingClientRect as unknown as jest.SpyInstance).mock.calls).toHaveLength(reads);
  });
});
