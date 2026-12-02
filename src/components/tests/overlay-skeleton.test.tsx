import '@testing-library/jest-dom';
import { useRef } from 'react';
import { render, screen } from '@testing-library/react';

import {
  Modal, ModalHeader, ModalBody, ModalFooter, ModalCloseButton, Popup, Button, Text, Title,
  ThemeProvider, defaultTheme,
} from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';
import { resetEscapeStack } from '../utils/escapeStack';

// `skeleton` on a Modal or a Popup makes the content a placeholder, not the dialog: an inert dialog
// can be neither focused nor closed. The dialog is marked busy, its content is inert and drawn as a
// placeholder, and the Modal's close button stays usable.

const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;

beforeEach(() => {
  resetStackCount();
  resetOverlayStack();
  resetEscapeStack();
});

describe('Modal skeleton', () => {
  it('should keep the dialog and its close button out of the placeholder', () => {
    render(wrap(
      <Modal open onClose={() => {}} title="Profile" skeleton footer={<Button>OK</Button>} noAnimation>
        <Text>Ada Lovelace</Text>
      </Modal>
    ));
    const dialog = screen.getByRole('dialog');

    expect(dialog).not.toHaveAttribute('inert');
    expect(dialog).not.toHaveAttribute('data-skeleton');
    expect(dialog).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Close' }).closest('[inert]')).toBeNull();

    // the content is the placeholder: body, footer and title
    for (const part of [dialog.querySelector('.vane-modal-body'), dialog.querySelector('.vane-modal-footer')]) {
      expect(part).toHaveAttribute('data-skeleton');
      expect(part).toHaveAttribute('inert');
    }
    const title = screen.getByText('Profile').closest('[data-skeleton]');
    expect(title).toHaveAttribute('inert');
    expect(title).toContainElement(screen.getByText('Profile'));
  });

  it('should reach the parts of a compound Modal, leaving its close button usable', () => {
    render(wrap(
      <Modal open onClose={() => {}} skeleton noAnimation>
        <ModalHeader><Title>Profile</Title><ModalCloseButton /></ModalHeader>
        <ModalBody data-testid="body"><Text>Ada Lovelace</Text></ModalBody>
        <ModalFooter data-testid="footer"><Button>Save</Button></ModalFooter>
      </Modal>
    ));

    expect(screen.getByRole('dialog')).not.toHaveAttribute('inert');
    expect(screen.getByRole('button', { name: 'Close' }).closest('[inert]')).toBeNull();
    expect(screen.getByTestId('body')).toHaveAttribute('inert');
    expect(screen.getByTestId('footer')).toHaveAttribute('inert');
    expect(screen.getByText('Profile').closest('[inert]')).not.toBeNull();
  });

  it('should let a part opt out with its own skeleton prop', () => {
    render(wrap(
      <Modal open onClose={() => {}} skeleton noAnimation aria-label="Profile">
        <ModalBody data-testid="body"><Text>Ada Lovelace</Text></ModalBody>
        <ModalFooter skeleton={false} data-testid="footer"><Button>Cancel</Button></ModalFooter>
      </Modal>
    ));

    expect(screen.getByTestId('body')).toHaveAttribute('data-skeleton');
    expect(screen.getByTestId('footer')).not.toHaveAttribute('data-skeleton');
    expect(screen.getByTestId('footer')).not.toHaveAttribute('inert');
  });

  it('should drop the placeholder from every part when skeleton turns off', () => {
    const ui = (skeleton: boolean) => wrap(
      <Modal open onClose={() => {}} title="Profile" skeleton={skeleton} noAnimation>
        <Text>Ada Lovelace</Text>
      </Modal>
    );
    const { rerender } = render(ui(true));
    rerender(ui(false));

    const dialog = screen.getByRole('dialog');
    expect(dialog).not.toHaveAttribute('aria-busy');
    expect(dialog.querySelector('[data-skeleton], [inert]')).toBeNull();
  });
});

describe('Popup skeleton', () => {
  function Filters({ skeleton = true }: { skeleton?: boolean }) {
    const anchorRef = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button ref={anchorRef}>Filters</button>
        <Popup open onClose={() => {}} anchorRef={anchorRef} aria-label="Filters" skeleton={skeleton} data-testid="popup">
          <Button>Paid only</Button>
        </Popup>
      </>
    );
  }

  it('should make the content box the placeholder, not the popup', () => {
    render(wrap(<Filters />));
    const popup = screen.getByTestId('popup');
    const content = popup.querySelector('.vane-popup-scroll');

    expect(popup).not.toHaveAttribute('inert');
    expect(popup).not.toHaveAttribute('data-skeleton');
    expect(popup).toHaveAttribute('aria-busy', 'true');
    expect(content).toHaveAttribute('data-skeleton');
    expect(content).toHaveAttribute('inert');
  });

  it('should not mark a loaded popup', () => {
    render(wrap(<Filters skeleton={false} />));
    const popup = screen.getByTestId('popup');
    expect(popup).not.toHaveAttribute('aria-busy');
    expect(popup.querySelector('[data-skeleton], [inert]')).toBeNull();
  });
});
