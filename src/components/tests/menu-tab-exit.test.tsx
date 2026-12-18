import '@testing-library/jest-dom';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Button, Menu, MenuItem, Modal, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';
import { getTabSequence } from '../utils/focusTrap';

// Tab in an open Menu closes it and moves on from its trigger. The library moves focus itself: the
// browser's own Tab started from the item while the menu was still open, and Firefox left focus on
// the trigger instead of the control after it. A Tab the library takes is default-prevented, so a
// keydown fired here shows which way the key went without a browser to move focus.

let offsetParent: PropertyDescriptor | undefined;
beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
  // jsdom has no layout: every element reports no offset parent and would count as hidden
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

const settle = () => act(() => { jest.advanceTimersByTime(400); });
const wrap = (ui: React.ReactElement) => render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

/** Press Tab (or Shift+Tab) on the focused element; true when the library took the key. */
function pressTab(shiftKey = false): boolean {
  const target = document.activeElement as HTMLElement;
  let prevented = false;
  act(() => { prevented = !fireEvent.keyDown(target, { key: 'Tab', shiftKey }); });
  return prevented;
}

function Page() {
  return (
    <>
      <Button data-testid="before">Before</Button>
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem data-testid="item1">Rename</MenuItem>
        <MenuItem data-testid="item2">Copy</MenuItem>
        <Menu trigger={<MenuItem data-testid="more">More</MenuItem>}>
          <MenuItem data-testid="leaf">Archive</MenuItem>
        </Menu>
      </Menu>
      <Button data-testid="after">After</Button>
    </>
  );
}

describe('Tab in an open Menu', () => {
  it('closes it and moves focus to the control after its trigger', () => {
    wrap(<Page />);
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    expect(screen.getByTestId('item1')).toHaveFocus();

    expect(pressTab()).toBe(true);
    expect(screen.getByTestId('after')).toHaveFocus();
    settle();
    expect(screen.queryByRole('menu')).toBeNull();
    // the close does not pull focus back to the trigger
    expect(screen.getByTestId('after')).toHaveFocus();
  });

  it('moves Shift+Tab to the control before its trigger', () => {
    wrap(<Page />);
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    fireEvent.keyDown(screen.getByTestId('item1'), { key: 'ArrowDown' });
    expect(screen.getByTestId('item2')).toHaveFocus();

    expect(pressTab(true)).toBe(true);
    expect(screen.getByTestId('before')).toHaveFocus();
    settle();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('goes on from the root trigger when the Tab is pressed in a submenu', () => {
    wrap(<Page />);
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    fireEvent.keyDown(screen.getByTestId('more'), { key: 'ArrowRight' });
    settle();
    expect(screen.getByTestId('leaf')).toHaveFocus();

    expect(pressTab()).toBe(true);
    expect(screen.getByTestId('after')).toHaveFocus();
    settle();
    expect(screen.queryAllByRole('menu')).toHaveLength(0);
  });

  it('wraps to the first stop of a dialog when its trigger is the last one', () => {
    wrap(
      <Modal open onClose={() => {}} aria-label="Report" noAnimation>
        <Button>Refresh</Button>
        <Menu trigger={<Button data-testid="trigger">Export</Button>}>
          <MenuItem data-testid="item1">CSV</MenuItem>
        </Menu>
      </Modal>,
    );
    settle();
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    expect(screen.getByTestId('item1')).toHaveFocus();

    const dialog = screen.getByRole('dialog', { name: 'Report' });
    const firstStop = getTabSequence(dialog)[0];
    expect(firstStop).not.toBe(screen.getByTestId('trigger'));

    expect(pressTab()).toBe(true);
    expect(firstStop).toHaveFocus();
    settle();
    expect(dialog).toBeInTheDocument();
  });

  it('leaves the key to the browser past the last stop of the page, and still closes', () => {
    wrap(
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem data-testid="item1">Rename</MenuItem>
      </Menu>,
    );
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    expect(screen.getByTestId('item1')).toHaveFocus();

    expect(pressTab()).toBe(false);
    settle();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
