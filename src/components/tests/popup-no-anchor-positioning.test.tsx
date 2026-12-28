import '@testing-library/jest-dom';
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { render, act } from '@testing-library/react';

import { Popup, ThemeProvider, defaultTheme } from '../../index';
import type { PopupProps } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';
import { drawnLeft } from './utils/drawnLeft';

// Engines without CSS anchor positioning (jsdom always takes this path) place the popup from script:
// on the requested side, or the other one when only that has more room, kept in the window and no
// taller than its side's room. It is placed again on scroll and resize and when its own size changes.

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const frames = async (n: number) => {
  for (let i = 0; i < n; i++) await nextFrame();
};

/** Something changes, and the next frames are drawn: the popup may be placed again in the event itself or
 *  in a frame after it. */
const change = (what: () => void) => act(async () => {
  what();
  await frames(2);
});

describe('Popup without CSS anchor positioning', () => {
  const rects: Record<string, { top: number; left: number; width: number; height: number }> = {};
  let measured = 0;
  let original: typeof HTMLElement.prototype.getBoundingClientRect;
  const originalInnerHeight = window.innerHeight;
  const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
  let resizeCallbacks: (() => void)[] = [];

  beforeEach(() => {
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
    rects.anchor = { top: 100, left: 50, width: 80, height: 30 };
    rects.pop = { top: 0, left: 0, width: 120, height: 40 };
    measured = 0;
    resizeCallbacks = [];
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 768 });
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
      constructor(callback: () => void) { resizeCallbacks.push(callback); }
      observe() {}
      disconnect() {}
    };
    original = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      const r = rects[this.dataset.testid ?? ''];
      if (!r) return original.call(this);
      measured++;
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
    };
  });

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = original;
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: originalInnerHeight });
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = originalResizeObserver;
  });

  function Harness(props: Partial<PopupProps>) {
    const ref = useRef<HTMLButtonElement>(null);
    return (
      <ThemeProvider theme={defaultTheme}>
        <div data-testid="spacer" />
        <button ref={ref} data-testid="anchor">Anchor</button>
        <Popup
          open
          anchorRef={ref}
          placeBottomStart
          aria-label="Details"
          noAnimation
          closeOnClickOutside={false}
          data-testid="pop"
          {...props}
        >
          <span data-testid="content">Details</span>
        </Popup>
      </ThemeProvider>
    );
  }

  const placedAt = (place: string, props: Partial<PopupProps> = {}) => <Harness placeBottomStart={false} {...{ [place]: true }} {...props} />;

  const popup = () => document.body.querySelector('[data-testid="pop"]') as HTMLElement;

  it('should sit under its anchor, no taller than the room below', () => {
    render(<Harness />);
    expect(popup().style.top).toBe('134px'); // anchor bottom 130 + offset 4
    expect(popup().style.left).toBe('50px');
    expect(popup().style.maxHeight).toBe('634px'); // 768 window - 130 - 4
    expect(popup()).toHaveAttribute('data-placement', 'bottom-start');
  });

  it('should go above its anchor when it does not fit below and there is more room above', () => {
    rects.anchor = { ...rects.anchor, top: 600 };
    rects.pop = { ...rects.pop, height: 300 };
    render(<Harness />);
    expect(popup().style.top).toBe('296px'); // 600 - 4 - 300
    expect(popup().style.maxHeight).toBe('596px');
    expect(popup()).toHaveAttribute('data-placement', 'top-start');
  });

  it('should stay below and scroll when below has more room than above', () => {
    rects.pop = { ...rects.pop, height: 1000 };
    render(<Harness />);
    expect(popup().style.top).toBe('134px');
    expect(popup().style.maxHeight).toBe('634px');
    expect(popup()).toHaveAttribute('data-placement', 'bottom-start');
  });

  // on a phone: a popup beside its anchor ran off the side of the screen when neither side had room for it
  describe('beside its anchor on a phone', () => {
    const originalInnerWidth = window.innerWidth;
    const setWidth = (value: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value });
    beforeEach(() => {
      setWidth(375);
      rects.anchor = { top: 300, left: 140, width: 70, height: 32 };
      rects.pop = { top: 0, left: 0, width: 262, height: 118 };
    });
    afterEach(() => setWidth(originalInnerWidth));
    const PLACES = ['Right', 'Left'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
    const openAt = (place: string) => render(placedAt(place));
    const at = () => [drawnLeft(popup().style, rects.pop.width), parseFloat(popup().style.top)];
    const levelOf = (place: string) => (place.endsWith('Start') ? 300 : place.endsWith('End') ? 214 : 257);

    it.each(PLACES)('%s: should be kept in the window, over its anchor, when neither side has room for it', async (place) => {
      openAt(place);
      await change(() => {});
      // where the browsers with anchor positioning put it
      expect(at()).toEqual([place.startsWith('placeLeft') ? 0 : 113, levelOf(place)]);
    });

    it.each(PLACES)('%s: should be kept in the window as its anchor moves and the window gets narrower', async (place) => {
      openAt(place);
      await change(() => {
        setWidth(320);
        window.dispatchEvent(new Event('resize'));
      });
      expect(at()).toEqual([place.startsWith('placeLeft') ? 0 : 58, levelOf(place)]);
      await change(() => {
        rects.anchor = { ...rects.anchor, left: 100, top: 320 };
        window.dispatchEvent(new Event('scroll'));
      });
      expect(at()).toEqual([place.startsWith('placeLeft') ? 0 : 58, levelOf(place) + 20]);
    });

    it('should take the side that has room for it, whichever side was asked for', async () => {
      rects.pop = { ...rects.pop, width: 120 };
      openAt('placeRightStart');
      await change(() => {});
      expect(at()).toEqual([214, 300]);
      expect(popup()).toHaveAttribute('data-placement', 'right-start');
      await change(() => {
        rects.anchor = { ...rects.anchor, left: 200 };
        window.dispatchEvent(new Event('scroll'));
      });
      expect(at()).toEqual([76, 300]);
      expect(popup()).toHaveAttribute('data-placement', 'left-start');
    });

    it('should start at the edge of a window that is narrower than itself', async () => {
      rects.pop = { ...rects.pop, width: 400 };
      openAt('placeRightStart');
      await change(() => {});
      expect(at()[0]).toBe(0);
    });
  });

  /** Lets it come to rest. */
  const rest = (what: () => void = () => {}) => act(async () => {
    what();
    await frames(5);
  });
  const moveAnchor = (to: Partial<(typeof rects)[string]>) => rest(() => {
    rects.anchor = { ...rects.anchor, ...to };
    window.dispatchEvent(new Event('scroll'));
  });

  // its arrow sits near the edge that `data-placement` names, so that has to be the one its anchor is at
  it.each([
    ['placeBottom', { top: 300 }, 'left', [[10, 0, 'bottom-start'], [500, 480, 'bottom'], [934, 904, 'bottom-end']]],
    ['placeTop', { top: 300 }, 'left', [[10, 0, 'top-start'], [500, 480, 'top'], [934, 904, 'top-end']]],
    ['placeRight', { left: 300 }, 'top', [[20, 0, 'right-start'], [300, 215, 'right'], [730, 568, 'right-end']]],
    ['placeLeft', { left: 300 }, 'top', [[20, 0, 'left-start'], [300, 215, 'left'], [730, 568, 'left-end']]],
  ] as const)('should name the edge that its anchor is at when it is centred and was pushed along that into the window: %s', async (place, at, axis, spots) => {
    // 120px wide, and tall enough to be pushed up and down
    rects.pop = { ...rects.pop, height: axis === 'top' ? 200 : 40 };
    rects.anchor = { ...rects.anchor, ...at };
    render(placedAt(place, { arrow: true }));
    for (const [to, start, name] of spots) {
      await moveAnchor({ [axis]: to });
      expect({ start: axis === 'left' ? drawnLeft(popup().style, rects.pop.width) : parseFloat(popup().style.top), name: popup().dataset.placement }).toEqual({ start, name });
    }
  });

  // a row of filters that scrolls sideways has an anchor that the edge of the window cuts
  describe('beside an anchor that the edge of the window cuts, or that is out of it', () => {
    it.each(['placeBottomStart', 'placeBottom', 'placeBottomEnd', 'placeTopStart', 'placeTop', 'placeTopEnd'])('%s: should be inside the window while any of its anchor is, and reach out to the near edge of one that is not', async (place) => {
      render(placedAt(place));
      // 80px wide, in a window of 1024px, and the popup 120px
      for (const [left, itsLeft] of [[984, 904], [1020, 904], [1024, 904], [1030, 910], [1300, 1180], [984, 904], [-40, 0], [-76, 0], [-80, 0], [-86, -6], [-300, -220]]) {
        await moveAnchor({ left });
        expect({ left, popup: parseFloat(popup().style.left) }).toEqual({ left, popup: itsLeft });
      }
    });

    it.each(['placeRightStart', 'placeRight', 'placeRightEnd', 'placeLeftStart', 'placeLeft', 'placeLeftEnd'])('%s: should be inside the window while any of its anchor is, and reach out to the near edge of one that is not', async (place) => {
      rects.anchor = { ...rects.anchor, left: 300 };
      render(placedAt(place));
      // 30px tall, in a window of 768px, and the popup 40px
      for (const [top, itsTop] of [[750, 728], [765, 728], [768, 728], [774, 734], [1000, 960], [750, 728], [-20, 0], [-28, 0], [-30, 0], [-36, -6], [-300, -270]]) {
        await moveAnchor({ top });
        expect({ top, popup: parseFloat(popup().style.top) }).toEqual({ top, popup: itsTop });
      }
    });

    it.each([['placeRightStart', -20], ['placeLeftStart', -20], ['placeRightEnd', 750], ['placeLeftEnd', 750]])('%s: should be no taller than the window with its anchor at %ipx', async (place, top) => {
      rects.anchor = { ...rects.anchor, left: 300, top };
      rects.pop = { ...rects.pop, height: 1000 };
      render(placedAt(place));
      await rest();
      expect([popup().style.top, popup().style.maxHeight]).toEqual(['0px', '768px']);
    });
  });

  // Its text did not wrap into the room beside the anchor: it lay over the anchor when it was wider than that.
  describe('beside its anchor with a text that wraps', () => {
    /** Its text on one line, and its longest word. */
    const LINE = 380;
    let word: number;
    const originalInnerWidth = window.innerWidth;
    const setWidth = (value: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value });
    /** The browser draws it as wide as its text, or as the room its insets leave, but no narrower than its longest word. */
    const widthNow = () => {
      const { left, right, width } = popup().style;
      return parseFloat(width) || Math.max(word, Math.min(LINE, window.innerWidth - (parseFloat(left) || 0) - (parseFloat(right) || 0)));
    };
    beforeEach(() => {
      word = 60;
      rects.anchor = { top: 300, left: 400, width: 80, height: 32 };
      Object.defineProperties(rects.pop, {
        width: { configurable: true, enumerable: true, get: widthNow },
        left: { configurable: true, enumerable: true, get: () => drawnLeft(popup().style, widthNow()) },
      });
    });
    afterEach(() => setWidth(originalInnerWidth));
    const PLACES = ['Right', 'Left'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
    const goTo = ([left, width]: readonly number[]) => rest(() => {
      const wider = width !== window.innerWidth;
      rects.anchor = { ...rects.anchor, left };
      setWidth(width);
      window.dispatchEvent(new Event(wider ? 'resize' : 'scroll'));
    });
    const drawn = () => ({ left: rects.pop.left, width: rects.pop.width });
    /** On the side asked for, or on the other one when only that has room for this width. */
    const beside = (place: string, width: number) => {
      const { left } = rects.anchor;
      const onLeft = place.startsWith('placeLeft') ? left - 4 >= width || window.innerWidth - left - 84 < width : window.innerWidth - left - 84 < width && left - 4 >= width;
      return { left: onLeft ? left - 4 - width : left + 84, width };
    };
    const roomierSide = () => Math.max(rects.anchor.left, window.innerWidth - rects.anchor.left - 80) - 4;

    it.each(PLACES)('%s: should be as wide as its text or as the roomier side, whichever is less, and as wide as before when there is room again', async (place) => {
      setWidth(700);
      rects.anchor = { ...rects.anchor, left: 250 };
      render(placedAt(place));
      // the roomier side has 366px, then 840, 336, 396, 316 and 840px: there and back
      expect(drawn()).toEqual(beside(place, 366));
      for (const stop of [[100, 1024], [340, 700], [400, 700], [100, 500], [844, 1024]]) {
        await goTo(stop);
        expect({ stop, ...drawn() }).toEqual({ stop, ...beside(place, Math.min(LINE, roomierSide())) });
      }
    });

    it.each(PLACES)('%s: should lie over its anchor only while neither side has room for its longest word', async (place) => {
      word = 262;
      setWidth(375);
      rects.anchor = { ...rects.anchor, left: 140 };
      render(placedAt(place));
      await rest();
      const overIt = { left: place.startsWith('placeLeft') ? 0 : 375 - word, width: word };
      expect(drawn()).toEqual(overIt);
      await goTo([16, 375]);
      expect(drawn()).toEqual(beside(place, 275));
      await goTo([140, 375]);
      expect(drawn()).toEqual(overIt);
    });
  });

  // With `matchWidth` it is as wide as its anchor, but no narrower or wider than its own limits let it.
  describe('as wide as its anchor, within limits of its own', () => {
    /** The browser draws it as wide as its style says, within its limits, or as its content: 240px. */
    const drawnWithin = (min: number, max: number) => {
      Object.defineProperty(rects.pop, 'width', { configurable: true, enumerable: true, get: () => Math.max(min, Math.min(parseFloat(popup().style.width) || 240, max)) });
    };

    it.each([
      // near the right edge of the window, where only the right edges can be level
      ['placeBottomStart', 60, 950, 882], ['placeBottomEnd', 60, 950, 882], ['placeTopEnd', 60, 950, 882],
      ['placeBottomStart', 60, 500, 500], ['placeBottomEnd', 60, 500, 432],
      // the 100px beside its anchor are too little for it
      ['placeRightStart', 60, 860, 728], ['placeLeftStart', 60, 104, 168], ['placeLeftEnd', 60, 500, 368],
    ])('%s: should be placed for its min-width of 128px, with an anchor of %ipx at %ipx', async (place, width, left, itsLeft) => {
      rects.anchor = { top: 300, height: 30, left, width };
      drawnWithin(128, Infinity);
      render(placedAt(place, { matchWidth: true, style: { minWidth: 128 } }));
      await rest();
      expect([drawnLeft(popup().style, rects.pop.width), rects.pop.width]).toEqual([itsLeft, 128]);
    });

    it.each([['placeBottomEnd', 500, 640], ['placeBottomStart', 500, 500], ['placeRightStart', 500, 804], ['placeLeftEnd', 500, 336]])('%s: should be placed for its max-width of 160px, with an anchor of 300px at %ipx', async (place, left, itsLeft) => {
      rects.anchor = { top: 300, height: 30, left, width: 300 };
      drawnWithin(0, 160);
      render(placedAt(place, { matchWidth: true, style: { maxWidth: 160 } }));
      await rest();
      expect([drawnLeft(popup().style, rects.pop.width), rects.pop.width]).toEqual([itsLeft, 160]);
    });

    it('should follow an anchor that gets wider and narrower', async () => {
      rects.anchor = { top: 300, height: 30, left: 500, width: 60 };
      drawnWithin(128, Infinity);
      render(placedAt('placeBottomEnd', { matchWidth: true, style: { minWidth: 128 } }));
      for (const width of [60, 200, 100, 140, 60]) {
        await rest(() => {
          rects.anchor = { ...rects.anchor, width };
          resizeCallbacks.forEach((callback) => callback());
        });
        const { left } = popup().style;
        expect({ width: rects.pop.width, right: parseFloat(left) + rects.pop.width }).toEqual({ width: Math.max(128, width), right: 500 + width });
      }
    });
  });

  it('should follow the window when it is resized and the anchor when the page scrolls', async () => {
    render(<Harness />);
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 400 });
    await change(() => window.dispatchEvent(new Event('resize')));
    expect(popup().style.maxHeight).toBe('266px');

    rects.anchor = { ...rects.anchor, top: 200 };
    await change(() => window.dispatchEvent(new Event('scroll')));
    expect(popup().style.top).toBe('234px');
  });

  it('should keep a top-placed popup on its anchor when its content grows', async () => {
    const { getByTestId } = render(placedAt('placeTopStart'));
    expect(popup().style.top).toBe('56px'); // anchor top 100 - offset 4 - height 40

    await change(() => {
      rects.pop = { ...rects.pop, height: 80 };
      getByTestId('content').textContent = 'Details with a much longer description';
      resizeCallbacks.forEach(callback => callback());
    });
    expect(popup().style.top).toBe('16px');
  });

  it('should measure once more after the first frame on open', async () => {
    render(placedAt('placeTopStart'));
    expect(popup().style.top).toBe('56px');

    // the popup settles to its final size after the first layout, with no DOM change
    rects.pop = { ...rects.pop, height: 60 };
    await act(async () => {
      await frames(2);
    });
    expect(popup().style.top).toBe('36px');
  });

  it('should not measure again while nothing scrolls, resizes or changes size', async () => {
    render(<Harness />);
    await act(async () => {
      await frames(2);
    });
    const settled = measured;
    await act(async () => {
      await frames(10);
    });
    expect(measured).toBe(settled);
  });

  // A height limit of its own (clampHeight, a class or a style) holds next to the room beside the anchor:
  // the smaller of the two is how tall the popup may get, above and below its anchor as beside it.
  describe('with a height limit of its own', () => {
    /** As tall as the content of the popup would make it. */
    const CONTENT = 1000;
    const computed = window.getComputedStyle;

    /** The px of a length, as a browser resolves it (jsdom gives it as it is written): a number of px, a
     *  variable with one, or the smallest of a few. Any other value is no limit. */
    const px = (length: string, element: Element): number => {
      const smallest = /^min\((.*)\)$/.exec(length);
      if (smallest) return Math.min(...smallest[1].split(/,(?![^(]*\))/).map((part) => px(part.trim(), element)));
      const variable = /^var\((--[\w-]+)\)$/.exec(length);
      if (variable) return px(computed(element).getPropertyValue(variable[1]).trim(), element);
      return /^[\d.]+px$/.test(length) ? parseFloat(length) : Infinity;
    };
    /** As tall as the browser draws the popup: its content, up to the max-height that applies to it. */
    const heightOf = (element: HTMLElement) => Math.min(CONTENT, px(computed(element).maxHeight, element));

    beforeEach(() => {
      jest.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        const style = computed(element, pseudo);
        const limit = px(style.maxHeight, element);
        return new Proxy(style, {
          get(target, name) {
            if (name === 'maxHeight') return limit === Infinity ? 'none' : `${limit}px`;
            const value = Reflect.get(target, name);
            return typeof value === 'function' ? value.bind(target) : value;
          },
        });
      });
      Object.defineProperty(rects.pop, 'height', { configurable: true, enumerable: true, get: () => heightOf(popup()) });
      for (const [name, of] of [['offsetHeight', heightOf], ['clientHeight', heightOf], ['scrollHeight', () => CONTENT]] as const) {
        Object.defineProperty(HTMLElement.prototype, name, {
          configurable: true,
          get(this: HTMLElement) {
            const own = document.body.querySelector<HTMLElement>('[data-testid="pop"]');
            return own?.contains(this) ? of(own) : 0;
          },
        });
      }
    });
    afterEach(() => {
      jest.restoreAllMocks();
      for (const name of ['offsetHeight', 'clientHeight', 'scrollHeight']) {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
      }
    });

    const LIMITS: [string, (limit: number) => Partial<PopupProps>][] = [
      ['clampHeight', (limit) => ({ clampHeight: true, style: { '--max-height': `${limit}px` } as CSSProperties })],
      ['a style', (limit) => ({ style: { maxHeight: limit } })],
      ['a class', () => ({ className: 'own-limit' })],
    ];
    const open = (own: (limit: number) => Partial<PopupProps>, limit: number, place: Partial<PopupProps> = {}) => render(
      <>
        <style>{`.own-limit { max-height: ${limit}px; } .max-h-\\(--max-height\\) { max-height: var(--max-height); }`}</style>
        <Harness {...own(limit)} {...place} />
      </>,
    );
    const box = () => {
      const top = parseFloat(popup().style.top);
      return { top, bottom: top + heightOf(popup()) };
    };

    describe.each(LIMITS)('set by %s', (_, own) => {
      it.each([[320, 320], [700, 634]])('should be as tall as the smaller of its %ipx limit and the room under its anchor', async (limit, height) => {
        open(own, limit);
        await change(() => {});
        // anchor bottom 130 + offset 4; the window ends at 768
        expect(box()).toEqual({ top: 134, bottom: 134 + height });
        expect(popup()).toHaveAttribute('data-placement', 'bottom-start');
      });

      it.each([[320, 320], [700, 596]])('should be as tall as the smaller of its %ipx limit and the room over its anchor', async (limit, height) => {
        rects.anchor = { ...rects.anchor, top: 600 };
        open(own, limit, { placeTopStart: true, placeBottomStart: false });
        await change(() => {});
        // anchor top 600 - offset 4
        expect(box()).toEqual({ top: 596 - height, bottom: 596 });
        expect(popup()).toHaveAttribute('data-placement', 'top-start');
      });

      it('should be as tall as the smaller of the two as the window shrinks and grows back', async () => {
        open(own, 320);
        const heights: number[] = [];
        for (const height of [400, 300, 768]) {
          await change(() => {
            Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: height });
            window.dispatchEvent(new Event('resize'));
          });
          heights.push(box().bottom - 134);
        }
        expect(heights).toEqual([266, 166, 320]);
      });

      it('should be no taller than its limit beside its anchor', async () => {
        open(own, 320, { placeRightStart: true, placeBottomStart: false });
        await change(() => {});
        expect(box()).toEqual({ top: 100, bottom: 420 });
      });
    });

    // it hangs down from its anchor's top edge or stands on its bottom edge, as the browsers with anchor
    // positioning have it: filling the window, it was no longer level with its anchor
    it.each([
      ['placeRightStart', 100, 100, 768], ['placeRightEnd', 100, 100, 768],
      ['placeRightStart', 600, 0, 630], ['placeLeftEnd', 600, 0, 630],
    ])('should be as tall as the room from its anchor edge on, %s with the anchor at %i', async (place, anchorTop, top, bottom) => {
      rects.anchor = { ...rects.anchor, top: anchorTop, left: 500 };
      for (const own of [{}, { style: { maxHeight: 700 } }]) {
        const { unmount } = render(<Harness {...own} placeBottomStart={false} {...{ [place]: true }} />);
        await change(() => {});
        expect(box()).toEqual({ top, bottom });
        unmount();
      }
    });

    it('should take a new limit while it is open', async () => {
      const at = (maxHeight: number) => <Harness style={{ maxHeight }} />;
      const { rerender } = render(at(320));
      const heights: number[] = [];
      for (const limit of [320, 200, 700]) {
        await change(() => rerender(at(limit)));
        await change(() => window.dispatchEvent(new Event('resize')));
        heights.push(box().bottom - box().top);
      }
      expect(heights).toEqual([320, 200, 634]);
    });
  });
});
