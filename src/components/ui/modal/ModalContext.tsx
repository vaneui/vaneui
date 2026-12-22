import { createContext, useContext } from 'react';
import type { SizeKey } from '../props';

/**
 * The size of the close button of a Modal of each size: one step below the dialog, never under xs
 * (the size of an IconButton beside a Title of that dialog).
 */
export const MODAL_CLOSE_BUTTON_SIZE: Readonly<Record<SizeKey, SizeKey>> = {
  xs: 'xs',
  sm: 'xs',
  md: 'sm',
  lg: 'md',
  xl: 'lg',
};

export interface ModalContextValue {
  onClose: () => void;
  titleId: string;
  bodyId: string;
  setTitleMounted: (mounted: boolean) => void;
  setBodyMounted: (mounted: boolean) => void;
  /**
   * `skeleton` on the Modal: its content is a placeholder. The parts take it (the header only for
   * its title), so the dialog itself and its close button stay usable.
   */
  skeleton?: boolean;
  /**
   * The size the Modal hands its close buttons (MODAL_CLOSE_BUTTON_SIZE of its resolved size), and
   * whether the Modal's size was chosen (its size prop, or a ThemeProvider default for
   * modal.content) rather than its built-in md. A chosen one beats a ThemeProvider default for
   * modal.closeButton; the built-in one gives way to it, like the size a Label hands down.
   */
  closeButtonSize?: { size: SizeKey; chosen: boolean };
}

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext() {
  return useContext(ModalContext);
}
