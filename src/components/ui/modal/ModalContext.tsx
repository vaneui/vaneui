import { createContext, useContext } from 'react';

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
}

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext() {
  return useContext(ModalContext);
}
