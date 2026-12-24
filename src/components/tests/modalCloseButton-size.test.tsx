import '@testing-library/jest-dom';
import type React from 'react';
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
import type { ThemeDefaults } from '../themeTypes';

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

/*
 * Where the size of the × comes from. The Modal hands its size down like a Label, Field, RadioGroup
 * or AvatarGroup does (CLAUDE.md, ThemeProvider: a chosen parent size beats a provider default for
 * the control, the parent's built-in size does not). Strongest first:
 *
 *   1. a size prop on the × itself
 *   2. a Modal size that was chosen (the Modal's size prop, or a ThemeProvider default for
 *      modal.content), one step down
 *   3. a ThemeProvider default for modal.closeButton
 *   4. the Modal's built-in md, one step down (sm)
 *   5. the ×'s own built-in size (sm, outside any Modal)
 */
describe('the size of the × follows the documented order for a size a parent hands down', () => {
  beforeEach(() => { resetStackCount(); resetOverlayStack(); });

  type SizeProps = Partial<Record<Size, boolean>>;
  const sized = (size?: Size): SizeProps => (size ? { [size]: true } : {});

  // The three ways a × appears in a Modal: a child of ModalHeader, the one a `title` brings, and
  // the corner one of a Modal without a title.
  const ways: { name: string; render: (modal: SizeProps) => React.ReactElement }[] = [
    {
      name: 'a × in ModalHeader',
      render: modal => (
        <Modal open onClose={() => {}} {...modal}>
          <ModalHeader><Title>Settings</Title><ModalCloseButton /></ModalHeader>
          <ModalBody>Body</ModalBody>
        </Modal>
      ),
    },
    {
      name: 'the × a `title` brings',
      render: modal => <Modal open onClose={() => {}} title="Settings" {...modal}>Body</Modal>,
    },
    {
      name: 'the corner × of a Modal without a title',
      render: modal => <Modal open onClose={() => {}} aria-label="Dialog" {...modal}>Body</Modal>,
    },
  ];

  const closeSize = (ui: React.ReactElement, themeDefaults: ThemeDefaults = {}) => {
    const { unmount } = render(<ThemeProvider themeDefaults={themeDefaults}>{ui}</ThemeProvider>);
    const size = screen.getByRole('button', { name: 'Close' }).getAttribute('data-size');
    unmount();
    resetStackCount();
    resetOverlayStack();
    return size;
  };
  const closeDefault = (size: Size): ThemeDefaults => ({ modal: { closeButton: { [size]: true } } });
  const modalDefault = (size: Size): ThemeDefaults => ({ modal: { content: { [size]: true } } });
  const both = (modal: Size, close: Size): ThemeDefaults =>
    ({ modal: { content: { [modal]: true }, closeButton: { [close]: true } } });

  describe.each(ways)('$name', (way) => {
    it("takes the Modal's built-in md one step down (sm) when nothing else is set", () => {
      expect(closeSize(way.render({}))).toBe('sm');
    });

    it('takes a ThemeProvider default for modal.closeButton inside a Modal whose size nobody chose', () => {
      expect(closeSize(way.render({}), closeDefault('lg'))).toBe('lg');
      expect(closeSize(way.render({}), closeDefault('xs'))).toBe('xs');
      expect(closeSize(way.render({}), closeDefault('xl'))).toBe('xl');
    });

    it('takes a size prop on the Modal, one step down, over a ThemeProvider default for modal.closeButton', () => {
      expect(closeSize(way.render(sized('xl')), closeDefault('md'))).toBe('lg');
      expect(closeSize(way.render(sized('xs')), closeDefault('lg'))).toBe('xs');
      // md written out is a chosen size, unlike the Modal's built-in md
      expect(closeSize(way.render(sized('md')), closeDefault('lg'))).toBe('sm');
    });

    it('takes a ThemeProvider default for the Modal, one step down, over one for modal.closeButton', () => {
      expect(closeSize(way.render({}), both('xl', 'md'))).toBe('lg');
      expect(closeSize(way.render({}), both('lg', 'xs'))).toBe('md');
      expect(closeSize(way.render({}), both('md', 'lg'))).toBe('sm');
    });

    it('takes the size prop on the Modal over a ThemeProvider default for the Modal', () => {
      expect(closeSize(way.render(sized('xs')), modalDefault('xl'))).toBe('xs');
      expect(closeSize(way.render(sized('xl')), both('xs', 'md'))).toBe('lg');
    });
  });

  it('a size prop on the × wins over everything', () => {
    const header = (own: Size, modal?: Size) => (
      <Modal open onClose={() => {}} {...sized(modal)}>
        <ModalHeader><Title>Settings</Title><ModalCloseButton {...sized(own)} /></ModalHeader>
        <ModalBody>Body</ModalBody>
      </Modal>
    );
    expect(closeSize(header('xs', 'xl'))).toBe('xs');
    expect(closeSize(header('md', 'xl'), both('xs', 'lg'))).toBe('md');
    expect(closeSize(header('xl'), both('xs', 'lg'))).toBe('xl');
    expect(closeSize(header('lg'), closeDefault('xs'))).toBe('lg');
  });

  it('a × outside any Modal takes a ThemeProvider default for modal.closeButton, else its built-in sm', () => {
    expect(closeSize(<ModalCloseButton />)).toBe('sm');
    expect(closeSize(<ModalCloseButton />, closeDefault('lg'))).toBe('lg');
    expect(closeSize(<ModalCloseButton />, modalDefault('xl'))).toBe('sm');
  });
});
