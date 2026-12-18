import '@testing-library/jest-dom';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Button, Col, Menu, MenuItem, PopupTrigger, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A popup is shown with its anchor as the popover's source, so the browser can put its content
// after the anchor in the Tab order. Chromium walks that order by itself, but Firefox, from the
// popup's last control, wraps back to its first instead of going on past the anchor. The library
// keeps the Tab key in that order in every engine, also where the source was given: here jsdom is
// given a popover API that takes the source, and the Tab out of the popup must still be taken.

const shownPopovers = new WeakSet<Element>();
const originalMatches = Element.prototype.matches;
let offsetParent: PropertyDescriptor | undefined;
let sourcesGiven = 0;

beforeAll(() => {
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement, options?: { source?: HTMLElement }) {
      if (options?.source) sourcesGiven++;
      shownPopovers.add(this);
    },
    hidePopover(this: HTMLElement) {
      shownPopovers.delete(this);
    },
  });
  Element.prototype.matches = function matches(this: Element, selector: string) {
    if (selector === ':popover-open') return shownPopovers.has(this);
    return originalMatches.call(this, selector);
  };
});
afterAll(() => {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  delete proto.showPopover;
  delete proto.hidePopover;
  Element.prototype.matches = originalMatches;
});

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  offsetParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get(this: HTMLElement) { return this.closest('[inert]') ? null : this.parentNode; },
  });
});
afterEach(() => {
  if (offsetParent) Object.defineProperty(HTMLElement.prototype, 'offsetParent', offsetParent);
  jest.useRealTimers();
});

/** Press Tab (or Shift+Tab) on the focused element; true when the library took the key. */
function pressTab(shiftKey = false): boolean {
  const target = document.activeElement as HTMLElement;
  let prevented = false;
  act(() => { prevented = !fireEvent.keyDown(target, { key: 'Tab', shiftKey }); });
  return prevented;
}

it('takes Tab from the last control of a popup shown with a source to the control after its trigger', () => {
  render(
    <ThemeProvider theme={defaultTheme}>
      <Button data-testid="before">Before</Button>
      <PopupTrigger popup={<Col><Button data-testid="in1">One</Button><Button data-testid="in2">Two</Button></Col>}>
        <Button data-testid="trigger">Filters</Button>
      </PopupTrigger>
      <Button data-testid="after">After</Button>
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByTestId('trigger'));
  act(() => { jest.advanceTimersByTime(100); });
  expect(sourcesGiven).toBeGreaterThan(0);

  act(() => { screen.getByTestId('in2').focus(); });
  expect(pressTab()).toBe(true);
  expect(screen.getByTestId('after')).toHaveFocus();

  act(() => { screen.getByTestId('in1').focus(); });
  expect(pressTab(true)).toBe(true);
  expect(screen.getByTestId('trigger')).toHaveFocus();
});

it('takes Tab from an item of a Menu shown with a source to the control after its trigger', () => {
  render(
    <ThemeProvider theme={defaultTheme}>
      <Button data-testid="before">Before</Button>
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem data-testid="item1">Rename</MenuItem>
      </Menu>
      <Button data-testid="after">After</Button>
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByTestId('trigger'));
  act(() => { jest.advanceTimersByTime(400); });
  expect(screen.getByTestId('item1')).toHaveFocus();

  expect(pressTab()).toBe(true);
  expect(screen.getByTestId('after')).toHaveFocus();
  act(() => { jest.advanceTimersByTime(400); });
  expect(screen.queryByRole('menu')).toBeNull();
  expect(screen.getByTestId('after')).toHaveFocus();
});
