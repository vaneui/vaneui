import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, act } from '@testing-library/react';

import { Popup, ThemeProvider, defaultTheme } from '../../index';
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

  function Harness({ placeTop = false }: { placeTop?: boolean }) {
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

  it('should follow the window when it is resized and the anchor when the page scrolls', () => {
    render(<Harness />);
    Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 400 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(popup().style.maxHeight).toBe('266px');

    rects.anchor = { ...rects.anchor, top: 200 };
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(popup().style.top).toBe('234px');
  });

  it('should keep a top-placed popup on its anchor when its content grows', () => {
    const { getByTestId } = render(<Harness placeTop />);
    expect(popup().style.top).toBe('56px'); // anchor top 100 - offset 4 - height 40

    act(() => {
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
});
