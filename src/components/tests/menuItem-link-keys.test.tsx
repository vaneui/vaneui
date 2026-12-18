import '@testing-library/jest-dom';
import { render, screen, fireEvent, act } from '@testing-library/react';

import { Button, Menu, MenuItem, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A MenuItem with href is a link: Enter on it is the browser's own link key, so Ctrl/Cmd+Enter
// opens it in a new tab and Shift+Enter in a new window. The item leaves Enter to the browser,
// whose click carries the modifier keys; a click of its own would drop them. Space is a menu key
// and still activates the item.

const wrap = (ui: React.ReactElement) => render(<ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>);

beforeEach(() => {
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
});

describe('modifier keys reach a MenuItem link', () => {
  const openMenu = async (items: React.ReactNode) => {
    wrap(<Menu trigger={<Button>Open</Button>} defaultOpen>{items}</Menu>);
    await act(async () => {});
  };

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
    ['Shift+Enter', { shiftKey: true }],
    ['Enter', {}],
  ])('leaves %s on a MenuItem with href to the browser', async (_name, modifiers) => {
    await openMenu(<MenuItem href="/settings">Settings</MenuItem>);
    const item = screen.getByRole('menuitem', { name: 'Settings' });
    const click = jest.fn();
    item.addEventListener('click', click);
    const notPrevented = fireEvent.keyDown(item, { key: 'Enter', ...modifiers });
    expect(notPrevented).toBe(true);
    // no click of its own, without the modifiers: the browser's click on the link carries them
    expect(click).not.toHaveBeenCalled();
  });

  it('activates a MenuItem link with Space (a menu key, not a link key)', async () => {
    await openMenu(<MenuItem href="/settings">Settings</MenuItem>);
    const item = screen.getByRole('menuitem', { name: 'Settings' });
    const click = jest.fn((e: Event) => e.preventDefault());
    item.addEventListener('click', click);
    expect(fireEvent.keyDown(item, { key: ' ' })).toBe(false);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('still activates a MenuItem button with Enter', async () => {
    const onClick = jest.fn();
    await openMenu(<MenuItem onClick={onClick}>Rename</MenuItem>);
    const item = screen.getByRole('menuitem', { name: 'Rename' });
    expect(fireEvent.keyDown(item, { key: 'Enter', ctrlKey: true })).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('blocks Enter on a disabled MenuItem link', async () => {
    await openMenu(<MenuItem href="/settings" disabled>Settings</MenuItem>);
    const item = screen.getByRole('menuitem', { name: 'Settings' });
    const click = jest.fn();
    item.addEventListener('click', click);
    expect(fireEvent.keyDown(item, { key: 'Enter', ctrlKey: true })).toBe(false);
    expect(click).not.toHaveBeenCalled();
  });
});
