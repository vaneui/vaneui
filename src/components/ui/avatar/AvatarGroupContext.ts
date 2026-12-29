import { createContext, useContext } from 'react';
import type { PassedSize } from '../label/LabelSizeContext';

/** The nearest AvatarGroup's size, and whether it was chosen (a prop or a provider default) or built in. */
export const AvatarGroupContext = createContext<PassedSize | null>(null);

export function useAvatarGroupSize(): PassedSize | null {
  return useContext(AvatarGroupContext);
}
