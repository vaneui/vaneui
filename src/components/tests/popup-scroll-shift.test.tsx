import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, fireEvent, act, screen, cleanup } from '@testing-library/react';

import { Popup, Menu, MenuItem, Button, Text, ThemeProvider, defaultTheme, type PopupProps } from '../../index';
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
let errorSpy: jest.SpyInstance;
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
    act(() => { jest.advanceTimersByTime(50); });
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
      expect({ scroll: [x, y], left: popup.style.left, top: popup.style.top }).toEqual({ scroll: [x, y], left: `${placed.left}px`, top: `${placed.top}px` });
      cleanup();
    }
  });

  it.each(AT_AN_EDGE)('should place a shifted popup beside its anchor and on the screen: %s', (_, place, anchor, placed) => {
    for (const [x, y] of SCROLLS) {
      setScroll(x, y);
      boxes = { anchor, popup: shiftedBy(x, y, placed) };
      const popup = open(place);
      expect(isPlacedByScript(popup)).toBe(true);
      const left = parseFloat(popup.style.left);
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
    const taken: number[][] = [];
    for (let by = 3; by <= 720 && taken.length === 0; by += 3) {
      for (const [x, y] of [[0, by], [by, 0], [-by, 0], [by, by]]) {
        setScroll(x, y);
        act(() => { fireEvent.scroll(window); });
        if (isPlacedByScript(popup)) taken.push([x, y]);
      }
    }
    expect(taken).toEqual([]);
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
    act(() => { fireEvent.scroll(window); });
    act(() => { jest.advanceTimersByTime(50); });

    expect(isPlacedByScript(popup)).toBe(true);
    expect([popup.style.left, popup.style.top]).toEqual([`${placed.left}px`, `${placed.top}px`]);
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
