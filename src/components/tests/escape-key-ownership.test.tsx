import '@testing-library/jest-dom';
import { useRef, useState } from 'react';
import { render, fireEvent, screen } from '@testing-library/react';

import { Modal, Popup, ThemeProvider, defaultTheme } from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// Escape closes the top layer only when the key is still the layer's to use: not while it ends an
// IME composition, and not after a widget inside the layer handled it (a combobox closing its list).

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

describe('Escape that belongs to something inside the layer', () => {
  beforeEach(() => {
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
  });

  it('should not close a Modal on an Escape that ends an IME composition', () => {
    const onClose = jest.fn();
    render(wrap(<Modal open onClose={onClose} title="Rename"><input aria-label="Name" /></Modal>));
    const input = screen.getByLabelText('Name');

    fireEvent.keyDown(input, { key: 'Escape', isComposing: true });
    expect(onClose).not.toHaveBeenCalled();

    // Safari reports the Escape that ends a composition with keyCode 229
    fireEvent.keyDown(input, { key: 'Escape', keyCode: 229 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should not close a Modal on an Escape a child widget handled with preventDefault', () => {
    function Assign() {
      const [listOpen, setListOpen] = useState(true);
      const [open, setOpen] = useState(true);
      return (
        <>
          <Modal open={open} onClose={() => setOpen(false)} title="Assign" noAnimation>
            <input
              aria-label="Assignee"
              aria-expanded={listOpen}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && listOpen) {
                  e.preventDefault();
                  setListOpen(false);
                }
              }}
            />
          </Modal>
          <output data-testid="state">{open ? 'open' : 'closed'}</output>
        </>
      );
    }
    render(wrap(<Assign />));
    const input = screen.getByLabelText('Assignee');

    // the first Escape closes the list
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('state')).toHaveTextContent('open');

    // the next one closes the dialog
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.getByTestId('state')).toHaveTextContent('closed');
  });

  it('should not close a Popup on an Escape a child handled with preventDefault', () => {
    const onClose = jest.fn();
    function Filters() {
      const anchorRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={anchorRef}>Filters</button>
          <Popup open onClose={onClose} anchorRef={anchorRef} aria-label="Filters">
            <input aria-label="Search" onKeyDown={(e) => { if (e.key === 'Escape') e.preventDefault(); }} />
          </Popup>
        </>
      );
    }
    render(wrap(<Filters />));
    fireEvent.keyDown(screen.getByLabelText('Search'), { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
});

// U-3: the browser closes a Select's open list on Escape after the key has gone through the page,
// without preventDefault, so the layer has to see the open list itself (`:open`, which jsdom lacks).
describe('Escape that closes the open list of a Select', () => {
  beforeEach(() => {
    resetStackCount();
    resetOverlayStack();
    resetEscapeStack();
  });

  /** Make `:open` match while `isOpen()` says so; other selectors go to the real matches(). */
  function stubOpen(isOpen: () => boolean | 'throw') {
    const real = Element.prototype.matches;
    return jest.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      if (selector !== ':open') return real.call(this, selector);
      const state = isOpen();
      if (state === 'throw') throw new SyntaxError(`'${selector}' is not a valid selector`);
      return state && this.tagName === 'SELECT';
    });
  }

  afterEach(() => jest.restoreAllMocks());

  it('should keep a Modal open on the Escape that closes its Select list, and close it on the next', () => {
    let listOpen = true;
    stubOpen(() => listOpen);
    const onClose = jest.fn();
    render(wrap(
      <Modal open onClose={onClose} title="Invite">
        <select aria-label="Role"><option>Viewer</option><option>Editor</option></select>
      </Modal>
    ));
    const select = screen.getByLabelText('Role');

    // the key comes from an option in the open list, or from the field itself
    fireEvent.keyDown(select.querySelector('option')!, { key: 'Escape' });
    fireEvent.keyDown(select, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    listOpen = false;
    fireEvent.keyDown(select, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should close the Modal on Escape where the browser does not know :open', () => {
    stubOpen(() => 'throw');
    const onClose = jest.fn();
    render(wrap(
      <Modal open onClose={onClose} title="Invite">
        <select aria-label="Role"><option>Viewer</option></select>
      </Modal>
    ));
    fireEvent.keyDown(screen.getByLabelText('Role'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
