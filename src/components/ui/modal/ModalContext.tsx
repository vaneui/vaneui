import { createContext, useContext } from 'react';
import type { SizeKey } from '../props';

/** The close button's size per Modal size: one step below it, never under xs. */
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
  /** The parts take it, so the dialog and its close button stay usable. */
  skeleton?: boolean;
  /** The size for the close buttons, and whether the Modal's own was chosen, which beats a provider default. */
  closeButtonSize?: { size: SizeKey; chosen: boolean };
}

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext() {
  return useContext(ModalContext);
}
