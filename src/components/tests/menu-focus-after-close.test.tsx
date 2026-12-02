import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Menu, MenuItem, Button, PopupTrigger, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

beforeEach(() => {
  jest.useFakeTimers();
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
});

afterEach(() => {
  jest.useRealTimers();
});

const settle = () => act(() => { jest.advanceTimersByTime(400); });
const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

// Closing a Menu or a click PopupTrigger returns focus to its trigger only when focus is still in
// the popup or went down with it: an action that moved focus on purpose keeps it there.
describe('Focus after a Menu or PopupTrigger closes', () => {
  function FileRow() {
    const [renaming, setRenaming] = useState(false);
    return (
      <>
        {renaming ? <input data-testid="rename" aria-label="File name" autoFocus /> : <span>report.pdf</span>}
        <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
          <MenuItem data-testid="rename-item" onClick={() => setRenaming(true)}>Rename</MenuItem>
          <MenuItem data-testid="copy-item">Copy</MenuItem>
        </Menu>
      </>
    );
  }

  it('should leave focus on the field a MenuItem showed', () => {
    render(wrap(<FileRow />));
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    expect(document.activeElement).toBe(screen.getByTestId('rename-item'));

    fireEvent.click(screen.getByTestId('rename-item'));
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('rename'));
  });

  it('should still return focus to the trigger after a plain item closes the menu', () => {
    render(wrap(<FileRow />));
    fireEvent.click(screen.getByTestId('trigger'));
    settle();

    fireEvent.click(screen.getByTestId('copy-item'));
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('trigger'));
  });

  it('should leave focus on the field a click PopupTrigger action showed', () => {
    function Title() {
      const [open, setOpen] = useState(false);
      const [editing, setEditing] = useState(false);
      return (
        <>
          {editing && <input data-testid="title" aria-label="Title" autoFocus />}
          <PopupTrigger
            open={open}
            onOpenChange={setOpen}
            popup={<Button data-testid="edit" onClick={() => { setOpen(false); setEditing(true); }}>Edit title</Button>}
          >
            <Button data-testid="more">More</Button>
          </PopupTrigger>
        </>
      );
    }
    render(wrap(<Title />));
    fireEvent.click(screen.getByTestId('more'));
    settle();
    screen.getByTestId('edit').focus();

    fireEvent.click(screen.getByTestId('edit'));
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('title'));
  });

  it('should return focus to a click PopupTrigger when Escape closes it from inside', () => {
    render(wrap(
      <PopupTrigger popup={<Button data-testid="inside">Inside</Button>}>
        <Button data-testid="more">More</Button>
      </PopupTrigger>
    ));
    fireEvent.click(screen.getByTestId('more'));
    settle();
    screen.getByTestId('inside').focus();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('more'));
  });
});

// A skeleton MenuItem is inert: it cannot take focus, so the menu's first focus and the arrow keys
// pass over it instead of stopping (or staying on the trigger).
describe('Skeleton MenuItems', () => {
  function Actions() {
    return (
      <Menu trigger={<Button data-testid="trigger">Actions</Button>}>
        <MenuItem skeleton data-testid="loading">Loading</MenuItem>
        <MenuItem data-testid="edit">Edit</MenuItem>
        <MenuItem skeleton data-testid="loading-2">Loading</MenuItem>
        <MenuItem data-testid="delete">Delete</MenuItem>
      </Menu>
    );
  }

  it('should give the first focus to the first item that is not a placeholder', () => {
    render(wrap(<Actions />));
    fireEvent.click(screen.getByTestId('trigger'));
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('edit'));
  });

  it('should move the arrow keys past placeholder items', () => {
    render(wrap(<Actions />));
    fireEvent.click(screen.getByTestId('trigger'));
    settle();

    fireEvent.keyDown(screen.getByTestId('edit'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByTestId('delete'));

    // wrapping from the last item skips the placeholder at the top too
    fireEvent.keyDown(screen.getByTestId('delete'), { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByTestId('edit'));

    fireEvent.keyDown(screen.getByTestId('edit'), { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByTestId('delete'));
  });
});
