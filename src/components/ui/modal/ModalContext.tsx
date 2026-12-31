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
  setTitleMounted: (mounted: boolean) => void;
  /** A body tells the dialog its id, which describes it, and takes it back with what this returns. */
  registerBody: (id: string) => () => void;
  /** The parts take it, so the dialog and its close button stay usable. */
  skeleton?: boolean;
  /** The size for the close buttons, and whether the Modal's own was chosen, which beats a provider default. */
  closeButtonSize?: { size: SizeKey; chosen: boolean };
}

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext() {
  return useContext(ModalContext);
}
