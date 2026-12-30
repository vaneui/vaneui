import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '@testing-library/react';

import {
  Modal,
  ModalBody,
  ModalHeader,
  ThemeProvider,
  defaultTheme
} from '../../index';

describe('ModalBody Component Tests', () => {

  describe('Basic Rendering', () => {
    it('should render with default classes', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody>Body Content</ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).toBeInTheDocument();
      // Default: flex column, gap, overflow-auto
      expect(body).toHaveClass('flex', 'flex-col');
      expect(body).toHaveClass('gap-(--gap-desktop)', 'max-tablet:gap-(--gap-tablet)', 'max-mobile:gap-(--gap-mobile)');
      expect(body).toHaveClass('overflow-auto');
    });

    it('should render children', () => {
      const { getByText } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody>Scrollable content here</ModalBody>
        </ThemeProvider>
      );

      expect(getByText('Scrollable content here')).toBeInTheDocument();
    });

    it('should have data-vane-type="layout"', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody>Body</ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).toHaveAttribute('data-vane-type', 'layout');
    });
  });

  describe('Ref Forwarding', () => {
    it('should forward ref to the body element', () => {
      const ref = React.createRef<HTMLDivElement>();
      render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody ref={ref}>Body</ModalBody>
        </ThemeProvider>
      );

      expect(ref.current).toBeInstanceOf(HTMLDivElement);
      expect(ref.current).toHaveClass('vane-modal-body');
    });
  });

  describe('Custom className', () => {
    it('should merge custom className with theme classes', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody className="custom-body">Body</ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).toHaveClass('flex', 'flex-col');
      expect(body).toHaveClass('custom-body');
    });
  });

  describe('Boolean Props Do Not Leak to DOM', () => {
    it('should not leak boolean props to DOM', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody flex column gap overflowAuto>
            Body
          </ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).not.toHaveAttribute('flex');
      expect(body).not.toHaveAttribute('column');
      expect(body).not.toHaveAttribute('gap');
      expect(body).not.toHaveAttribute('overflowAuto');
    });
  });

  describe('Layout Overrides', () => {
    it('should allow overriding default direction to row', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody row>Body</ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).toHaveClass('flex-row');
      expect(body).not.toHaveClass('flex-col');
    });

    it('should allow disabling overflow', () => {
      const { container } = render(
        <ThemeProvider theme={defaultTheme}>
          <ModalBody overflowHidden>Body</ModalBody>
        </ThemeProvider>
      );

      const body = container.querySelector('.vane-modal-body');
      expect(body).toHaveClass('overflow-hidden');
      expect(body).not.toHaveClass('overflow-auto');
    });
  });

  describe('The description a screen reader reads for the dialog', () => {
    const wrap = (ui: React.ReactElement) => <ThemeProvider theme={defaultTheme}>{ui}</ThemeProvider>;
    const dialog = () => screen.getByRole('dialog');
    const describers = () => (dialog().getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);

    /** Every id the dialog names is on the page, and no id is there twice. */
    const expectSoundIds = () => {
      for (const id of describers()) {
        expect(document.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
      }
      const ids = Array.from(document.querySelectorAll('[id]'), element => element.id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    };

    it('is the body, also when the body has an id of its own', () => {
      render(wrap(<Modal open title="Terms"><ModalBody id="terms">You agree to pay.</ModalBody></Modal>));
      expect(document.getElementById('terms')).toHaveTextContent('You agree to pay.');
      expect(dialog()).toHaveAccessibleDescription('You agree to pay.');
      expectSoundIds();
    });

    it('is the body with an id of its own in strict mode', () => {
      render(
        <React.StrictMode>
          {wrap(<Modal open title="Terms"><ModalBody id="terms">You agree to pay.</ModalBody></Modal>)}
        </React.StrictMode>
      );
      expect(dialog()).toHaveAccessibleDescription('You agree to pay.');
      expectSoundIds();
    });

    it('follows an id that changes, comes and goes while the dialog is open', () => {
      const ui = (id?: string) => wrap(
        <Modal open title="Terms"><ModalBody id={id}>You agree to pay.</ModalBody></Modal>
      );
      const { rerender } = render(ui());
      for (const id of ['terms', 'terms-2', undefined, 'terms']) {
        rerender(ui(id));
        expect(dialog()).toHaveAccessibleDescription('You agree to pay.');
        expectSoundIds();
      }
    });

    it('is gone once the body with an id of its own is taken out', () => {
      const ui = (body: boolean) => wrap(
        <Modal open>
          <ModalHeader>Terms</ModalHeader>
          {body ? <ModalBody id="terms">You agree to pay.</ModalBody> : null}
        </Modal>
      );
      const { rerender } = render(ui(true));
      expect(dialog()).toHaveAccessibleDescription('You agree to pay.');
      rerender(ui(false));
      expect(dialog()).not.toHaveAttribute('aria-describedby');
      rerender(ui(true));
      expect(dialog()).toHaveAccessibleDescription('You agree to pay.');
    });

    it('comes from a body of its own id each when a dialog has two', () => {
      const ui = (first: boolean, second: boolean) => wrap(
        <Modal open>
          <ModalHeader>Terms</ModalHeader>
          {first ? <ModalBody key="first">You agree to pay.</ModalBody> : null}
          {second ? <ModalBody key="second">You can cancel.</ModalBody> : null}
        </Modal>
      );
      const { rerender } = render(ui(true, true));
      expectSoundIds();
      expect(dialog()).toHaveAccessibleDescription(expect.stringMatching(/You agree to pay\.|You can cancel\./));

      rerender(ui(true, false));
      expectSoundIds();
      expect(dialog()).toHaveAccessibleDescription('You agree to pay.');

      rerender(ui(true, true));
      rerender(ui(false, true));
      expectSoundIds();
      expect(dialog()).toHaveAccessibleDescription('You can cancel.');
    });

    it('is the one the Modal names itself, when it names one', () => {
      render(wrap(
        <>
          <p id="summary">The short version.</p>
          <Modal open title="Terms" aria-describedby="summary"><ModalBody id="terms">You agree to pay.</ModalBody></Modal>
        </>
      ));
      expect(dialog()).toHaveAttribute('aria-describedby', 'summary');
      expect(document.getElementById('terms')).toHaveTextContent('You agree to pay.');
    });
  });
});
