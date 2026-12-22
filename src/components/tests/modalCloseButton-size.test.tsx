import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Title,
  ThemeProvider,
} from '../../index';
import { resetStackCount } from '../utils/stackingContext';
import { resetOverlayStack } from '../utils/overlayStack';

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// The × of a Modal is an icon button one size step below its dialog, and never under xs.
const CLOSE_SIZE: Record<Size, Size> = { xs: 'xs', sm: 'xs', md: 'sm', lg: 'md', xl: 'lg' };
const SIZES = Object.keys(CLOSE_SIZE) as Size[];

const sizeProp = (size: Size) => ({ [size]: true });

describe('ModalCloseButton follows the size of its Modal', () => {
  beforeEach(() => { resetStackCount(); resetOverlayStack(); });

  it.each(SIZES)('a %s Modal gives the × in its header the size one step below', (size) => {
    render(
      <Modal open onClose={() => {}} {...sizeProp(size)}>
        <ModalHeader>
          <Title>Settings</Title>
          <ModalCloseButton />
        </ModalHeader>
        <ModalBody>Body</ModalBody>
      </Modal>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', CLOSE_SIZE[size]);
  });

  it.each(SIZES)('a %s Modal gives its own close button (from `title`) the size one step below', (size) => {
    render(
      <Modal open onClose={() => {}} title="Settings" {...sizeProp(size)}>
        Body
      </Modal>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', CLOSE_SIZE[size]);
  });

  it.each(SIZES)('a %s Modal without a title gives its corner close button the size one step below', (size) => {
    render(
      <Modal open onClose={() => {}} aria-label="Dialog" {...sizeProp(size)}>
        Body
      </Modal>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', CLOSE_SIZE[size]);
  });

  it('a Modal sized by a ThemeProvider default hands that size on too', () => {
    render(
      <ThemeProvider themeDefaults={{ modal: { content: { xl: true } } }}>
        <Modal open onClose={() => {}} title="Settings">Body</Modal>
      </ThemeProvider>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute('data-size', 'xl');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', 'lg');
  });

  it('a size prop on the × still wins over its Modal', () => {
    render(
      <Modal open onClose={() => {}} xl>
        <ModalHeader>
          <Title>Settings</Title>
          <ModalCloseButton xs />
        </ModalHeader>
        <ModalBody>Body</ModalBody>
      </Modal>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', 'xs');
  });

  it('a ThemeProvider default for modal.closeButton still wins over its Modal', () => {
    render(
      <ThemeProvider themeDefaults={{ modal: { closeButton: { md: true } } }}>
        <Modal open onClose={() => {}} xl title="Settings">Body</Modal>
      </ThemeProvider>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', 'md');
  });

  it('keeps its other × defaults (secondary, outline) at every Modal size', () => {
    render(
      <Modal open onClose={() => {}} lg title="Settings">Body</Modal>
    );
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).toHaveAttribute('data-appearance', 'secondary');
    expect(button).toHaveAttribute('data-variant', 'outline');
    expect(button).toHaveClass('vane-modal-close');
  });

  it('a × outside any Modal keeps the built-in sm size', () => {
    render(<ModalCloseButton />);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('data-size', 'sm');
  });

  it('takes the size of the nearest Modal when one opens from another', () => {
    render(
      <Modal open onClose={() => {}} xl title="Outer">
        <Modal open onClose={() => {}} sm title="Inner">Inner body</Modal>
      </Modal>
    );
    const [outer, inner] = screen.getAllByRole('button', { name: 'Close' });
    expect(outer).toHaveAttribute('data-size', 'lg');
    expect(inner).toHaveAttribute('data-size', 'xs');
  });
});
