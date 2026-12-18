import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Popup, Text, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A popup taller than the room on both sides of its anchor takes a capped @position-try option and
// scrolls inside. WebKit runs the options again from the first, uncapped one on every style change
// inside the popup (an item's hover or focus, the scroll fade), so the scroll box stopped
// overflowing and lost its scroll position: a long menu jumped back to its top and End focused an
// item out of view. Once placed, a capped popup keeps the box the browser gave it, with no options
// left to run, until the page scrolls, the window resizes or its content changes size.
// jsdom has no CSS.supports and no layout: the anchor path is switched on for this file (the check is
// made once and remembered) and the boxes and scroll sizes are given.

const originalCSS = (globalThis as { CSS?: unknown }).CSS;
(globalThis as { CSS?: unknown }).CSS = { supports: () => true };
afterAll(() => {
  (globalThis as { CSS?: unknown }).CSS = originalCSS;
});

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

type Box = { top: number; left: number; width: number; height: number };
const rect = ({ top, left, width, height }: Box) =>
  ({ top, left, width, height, x: left, y: top, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect;

const anchorBox = { top: 300, left: 100, width: 80, height: 32 };
// under the anchor, as tall as the room left below it (a 667px screen), 4px away
const placedBox = { top: 336, left: 100, width: 200, height: 331 };

let boxes: Record<string, Box> = {};
let contentHeight = 515;
const spies: jest.SpyInstance[] = [];

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  boxes = { anchor: anchorBox, popup: placedBox };
  contentHeight = 515;
  spies.push(jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const box = boxes[this.getAttribute('data-testid') ?? ''];
    return box ? rect(box) : rect({ top: 0, left: 0, width: 0, height: 0 });
  }));
  // the popup's scroll box holds content taller than itself
  const scrollBox = (el: HTMLElement) => el.classList.contains('vane-popup-scroll');
  spies.push(jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return scrollBox(this) ? contentHeight : 0;
  }));
  spies.push(jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return scrollBox(this) ? placedBox.height - 6 : 0;
  }));
});

afterEach(() => {
  spies.splice(0).forEach((spy) => spy.mockRestore());
  jest.useRealTimers();
});

function Anchored({ style }: { style?: React.CSSProperties }) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} data-testid="anchor">Actions</button>
      <Popup anchorRef={anchorRef} open placeBottomStart noAnimation aria-label="Actions" data-testid="popup" style={style}>
        <Text>Action number 1</Text>
      </Popup>
    </>
  );
}

const frame = () => act(() => { jest.advanceTimersByTime(50); });
const isPinned = (popup: HTMLElement) => popup.style.getPropertyValue('position-try-fallbacks') === 'none';

describe('Popup: a capped popup keeps the box the browser gave it', () => {
  it('should hold a popup that scrolls inside at the place and size it was given', () => {
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    expect(popup.style.getPropertyValue('position-area')).not.toBe('none');
    expect(isPinned(popup)).toBe(false);

    frame();

    expect(isPinned(popup)).toBe(true);
    expect(popup.style.getPropertyValue('position-area')).toBe('none');
    expect(popup.style.position).toBe('fixed');
    expect(popup.style.top).toBe('336px');
    expect(popup.style.left).toBe('100px');
    expect(popup.style.height).toBe('331px');
    expect(popup.style.width).toBe('200px');
  });

  it('should keep the box while its own content scrolls', () => {
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    frame();
    expect(isPinned(popup)).toBe(true);

    fireEvent.scroll(popup.querySelector('.vane-popup-scroll')!);
    frame();

    expect(isPinned(popup)).toBe(true);
  });

  it('should let the browser place it again when the page scrolls or the window resizes', () => {
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    frame();
    expect(isPinned(popup)).toBe(true);

    act(() => { fireEvent.scroll(window); });
    expect(isPinned(popup)).toBe(false);
    expect(popup.style.getPropertyValue('position-area')).not.toBe('none');

    // the anchor moved with the page: the popup is held again where the browser put it next
    boxes = { anchor: { ...anchorBox, top: 200 }, popup: { ...placedBox, top: 236, height: 431 } };
    frame();
    expect(isPinned(popup)).toBe(true);
    expect(popup.style.top).toBe('236px');

    act(() => { fireEvent(window, new Event('resize')); });
    expect(isPinned(popup)).toBe(false);
    frame();
    expect(isPinned(popup)).toBe(true);
  });

  it('should leave a popup whose content fits to the browser', () => {
    contentHeight = 120;
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    frame();
    expect(isPinned(popup)).toBe(false);
  });

  it('should leave a popup with a max-height of its own to the browser', () => {
    render(wrap(<Anchored style={{ maxHeight: 200 }} />));
    const popup = screen.getByTestId('popup');
    frame();
    expect(isPinned(popup)).toBe(false);
  });
});
