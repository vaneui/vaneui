import '@testing-library/jest-dom';
import { useState } from 'react';
import { render, fireEvent, act, screen } from '@testing-library/react';

import { Modal, Button, PopupTrigger, Text, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// A Modal opened from a button inside a popup belongs to that popup: a press inside the dialog is
// not a press outside the popup, so neither closes (the Modal is rendered inside the popup's
// content and would unmount with it).
describe('Modal opened from inside a PopupTrigger popup', () => {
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

  function EditNote() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button data-testid="edit" onClick={() => setOpen(true)}>Edit note</Button>
        <Modal open={open} onClose={() => setOpen(false)} title="Edit note">
          <input data-testid="note" aria-label="Note" />
        </Modal>
      </>
    );
  }

  function Note() {
    return (
      <ThemeProvider theme={defaultTheme}>
        <PopupTrigger popup={<><Text>Buy milk</Text><EditNote /></>}>
          <Button data-testid="trigger">Note</Button>
        </PopupTrigger>
      </ThemeProvider>
    );
  }

  const openDialog = () => {
    fireEvent.click(screen.getByTestId('trigger'));
    settle();
    const edit = screen.getByTestId('edit');
    edit.focus();
    fireEvent.mouseDown(edit);
    fireEvent.click(edit);
    settle();
  };

  it('should keep the popup and the dialog open on a press inside the dialog', () => {
    render(<Note />);
    openDialog();
    expect(screen.getByRole('dialog', { name: 'Edit note' })).toBeInTheDocument();

    const note = screen.getByTestId('note');
    fireEvent.mouseDown(note);
    fireEvent.click(note);
    settle();

    expect(screen.getByRole('dialog', { name: 'Edit note' })).toBeInTheDocument();
    expect(screen.getByTestId('edit')).toBeInTheDocument();
  });

  it('should close the dialog first on Escape, then the popup', () => {
    render(<Note />);
    openDialog();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();
    expect(screen.queryByRole('dialog', { name: 'Edit note' })).not.toBeInTheDocument();
    expect(screen.getByTestId('edit')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    settle();
    expect(screen.queryByTestId('edit')).not.toBeInTheDocument();
  });
});
