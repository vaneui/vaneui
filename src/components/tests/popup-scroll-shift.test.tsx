import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Popup, Menu, MenuItem, Button, Text, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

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
const setScroll = (x: number, y: number) => {
  Object.defineProperty(window, 'scrollX', { value: x, configurable: true });
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
};

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  boxes = {};
  rectSpy = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const box = boxes[this.getAttribute('data-testid') ?? ''];
    return box ? rect(box) : rect({ top: 0, left: 0, width: 0, height: 0 });
  });
});

afterEach(() => {
  rectSpy.mockRestore();
  setScroll(0, 0);
  jest.useRealTimers();
});

function Anchored() {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} data-testid="anchor">Filters</button>
      <Popup anchorRef={anchorRef} open placeBottomStart noAnimation aria-label="Filters" data-testid="popup">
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

    act(() => { jest.advanceTimersByTime(50); });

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

    act(() => { jest.advanceTimersByTime(50); });
    fireEvent.scroll(window);

    expect(popup.style.getPropertyValue('position-area')).not.toBe('');
    expect(popup.style.top).toBe('');
  });

  it('should keep the CSS anchor path on a page at scroll 0', () => {
    boxes = { anchor: anchorBox, popup: { ...placedBox, top: -500 } };
    render(wrap(<Anchored />));
    act(() => { jest.advanceTimersByTime(50); });
    expect(screen.getByTestId('popup').style.getPropertyValue('position-area')).not.toBe('');
  });

  it('should check again on scroll, where the shift shows up', () => {
    boxes = { anchor: anchorBox, popup: placedBox };
    render(wrap(<Anchored />));
    const popup = screen.getByTestId('popup');
    act(() => { jest.advanceTimersByTime(50); });
    expect(popup.style.getPropertyValue('position-area')).not.toBe('');

    setScroll(0, 600);
    boxes.popup = { ...placedBox, top: placedBox.top - 600 };
    act(() => { fireEvent.scroll(window); });

    expect(popup.style.getPropertyValue('position-area')).toBe('');
    expect(popup.style.top).toBe('406px');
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
