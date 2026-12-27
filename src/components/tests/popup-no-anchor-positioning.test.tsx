import '@testing-library/jest-dom';
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { render, act } from '@testing-library/react';

import { Popup, ThemeProvider, defaultTheme } from '../../index';
import type { PopupProps } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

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

  function Harness({ placeTop = false, ...props }: { placeTop?: boolean } & Partial<PopupProps>) {
    const ref = useRef<HTMLButtonElement>(null);
    return (
      <ThemeProvider theme={defaultTheme}>
        <div data-testid="spacer" />
        <button ref={ref} data-testid="anchor">Anchor</button>
        <Popup
          open
          anchorRef={ref}
          placeBottomStart={!placeTop}
          placeTopStart={placeTop}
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
    const openAt = (place: string) => render(<Harness placeBottomStart={false} {...{ [place]: true }} />);
    const at = () => [parseFloat(popup().style.left), parseFloat(popup().style.top)];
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
    const { getByTestId } = render(<Harness placeTop />);
    expect(popup().style.top).toBe('56px'); // anchor top 100 - offset 4 - height 40

    await change(() => {
      rects.pop = { ...rects.pop, height: 80 };
      getByTestId('content').textContent = 'Details with a much longer description';
      resizeCallbacks.forEach(callback => callback());
    });
    expect(popup().style.top).toBe('16px');
  });

  it('should measure once more after the first frame on open', async () => {
    render(<Harness placeTop />);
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
