import '@testing-library/jest-dom';
import { Fragment, StrictMode, useRef, useState } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';

import { Modal, Menu, MenuItem, Button, Popup, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// The menu item is gone when the dialog closes, so focus goes to the menu's trigger.
describe('Modal focus return through a closed menu', () => {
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

  // The Modal comes before the Menu, so its effects run first and see the item, not the trigger, in focus.
  function ConfirmFromMenu({ keepMounted = false }: { keepMounted?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
      <ThemeProvider theme={defaultTheme}>
        <a href="#main" data-testid="skip-link">Skip to content</a>
        <Modal open={open} onClose={() => setOpen(false)} title="Delete this file?" data-testid="confirm">
          <Button data-testid="cancel" onClick={() => setOpen(false)}>Cancel</Button>
        </Modal>
        <Menu trigger={<Button data-testid="menu-trigger">Actions</Button>} keepMounted={keepMounted}>
          <MenuItem data-testid="delete" onClick={() => setOpen(true)}>Delete</MenuItem>
        </Menu>
      </ThemeProvider>
    );
  }

  function openConfirmFromMenu(getByTestId: (id: string) => HTMLElement) {
    fireEvent.click(getByTestId('menu-trigger'));
    settle();
    const item = document.body.querySelector('[data-testid="delete"]') as HTMLElement;
    act(() => { item.focus(); });
    expect(document.activeElement).toBe(item);
    fireEvent.click(item);
    // the menu finishes closing and unmounts while the dialog is open
    settle();
    expect(document.body.querySelector('[data-testid="confirm"]')).toBeInTheDocument();
  }

  it('should return focus to the menu trigger when the dialog closes', () => {
    const { getByTestId } = render(<ConfirmFromMenu />);
    openConfirmFromMenu(getByTestId);
    expect(document.body.querySelector('[data-testid="delete"]')).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();

    expect(document.body.querySelector('[data-testid="confirm"]')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(getByTestId('menu-trigger'));
  });

  it('should return focus to the menu trigger when the closed menu is kept mounted', () => {
    const { getByTestId } = render(<ConfirmFromMenu keepMounted />);
    openConfirmFromMenu(getByTestId);
    // the item is still in the DOM, inside the hidden menu
    expect(document.body.querySelector('[data-testid="delete"]')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();

    expect(document.activeElement).toBe(getByTestId('menu-trigger'));
  });

  it('should return focus to the anchor of a popup that closed behind a dialog', () => {
    function ConfirmFromPopup() {
      const [popupOpen, setPopupOpen] = useState(true);
      const [open, setOpen] = useState(false);
      const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
      return (
        <ThemeProvider theme={defaultTheme}>
          <Modal open={open} onClose={() => setOpen(false)} title="Confirm" data-testid="confirm">
            content
          </Modal>
          <button ref={setAnchor} data-testid="anchor">Anchor</button>
          <Popup open={popupOpen} anchorRef={{ current: anchor }} aria-label="Panel" onClose={() => setPopupOpen(false)}>
            <button data-testid="in-popup" onClick={() => { setOpen(true); setPopupOpen(false); }}>Open dialog</button>
          </Popup>
        </ThemeProvider>
      );
    }
    const { getByTestId } = render(<ConfirmFromPopup />);
    settle();
    const inPopup = document.body.querySelector('[data-testid="in-popup"]') as HTMLElement;
    act(() => { inPopup.focus(); });
    fireEvent.click(inPopup);
    settle();
    expect(document.body.querySelector('[data-testid="in-popup"]')).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();

    expect(document.activeElement).toBe(getByTestId('anchor'));
  });
});

// A dialog takes the first focus a frame after it opens, and Escape can come before that frame.
describe('A dialog and the frame of its first focus', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const pass = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });
  const FRAME = 20;
  const EXIT = 400;

  function ModalFromButton() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button data-testid="opener" onClick={() => setOpen(true)}>Rename</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Rename file">content</Modal>
      </>
    );
  }

  // In a browser this one is inert while it closes and refuses the focus; jsdom does not know inert.
  function ModalPopupFromButton() {
    const anchorRef = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button ref={anchorRef} data-testid="opener" onClick={() => setOpen(true)}>Rename</Button>
        <Popup modal open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} aria-label="Rename file">content</Popup>
      </>
    );
  }

  describe.each([
    ['Modal', ModalFromButton],
    ['Popup modal', ModalPopupFromButton],
  ])('%s', (_, FromButton) => {
    const openFromButton = () => {
      const opener = screen.getByTestId('opener');
      opener.focus();
      fireEvent.click(opener);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      return opener;
    };

    it('should leave the focus on the opener when Escape closes it before that frame', () => {
      render(<ThemeProvider theme={defaultTheme}><FromButton /></ThemeProvider>);
      const opener = openFromButton();

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(document.activeElement).toBe(opener);

      pass(FRAME);
      // still there, in its exit animation, and no longer the place for the focus
      expect(document.body.querySelector('[role="dialog"]')).toBeInTheDocument();
      expect(document.activeElement).toBe(opener);

      pass(EXIT);
      expect(document.body.querySelector('[role="dialog"]')).not.toBeInTheDocument();
      expect(document.activeElement).toBe(opener);
    });

    it.each([
      ['', Fragment],
      [' under StrictMode', StrictMode],
    ])('should take the focus in that frame when it stays open%s', (_, Mode) => {
      render(<Mode><ThemeProvider theme={defaultTheme}><FromButton /></ThemeProvider></Mode>);
      openFromButton();

      pass(FRAME);
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
      pass(EXIT);
      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    });
  });

  // In place it opens as it mounts, where StrictMode sets the trap, releases it and sets it again.
  it('should take the focus when it mounts open under StrictMode', () => {
    render(
      <StrictMode>
        <ThemeProvider theme={defaultTheme}>
          <Modal open portal={false} onClose={() => {}} title="Rename file">content</Modal>
        </ThemeProvider>
      </StrictMode>
    );

    pass(FRAME);
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });
});
