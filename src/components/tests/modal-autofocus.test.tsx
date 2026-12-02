import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Modal, Button, Input, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A field with autoFocus inside a Modal keeps the focus it took, and closing the dialog sends
// focus back to the button that opened it (not to the field, which is gone).
describe('Modal with an autoFocus field', () => {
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

  function Rename() {
    const [open, setOpen] = useState(false);
    return (
      <ThemeProvider theme={defaultTheme}>
        <Button data-testid="open" onClick={() => setOpen(true)}>Rename</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Rename file" noAnimation>
          <Input data-testid="name" aria-label="Name" defaultValue="report.pdf" autoFocus />
        </Modal>
      </ThemeProvider>
    );
  }

  it('should leave focus on the autoFocus field after the dialog opens', () => {
    render(<Rename />);
    const opener = screen.getByTestId('open');
    opener.focus();
    fireEvent.click(opener);
    settle();

    expect(document.activeElement).toBe(screen.getByTestId('name'));
  });

  it('should return focus to the opener when the dialog closes', () => {
    render(<Rename />);
    const opener = screen.getByTestId('open');
    opener.focus();
    fireEvent.click(opener);
    settle();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(opener);
  });
});
