import { createContext, useContext } from 'react';
import type { PassedSize } from '../label/LabelSizeContext';

/** Resolved size of the nearest AvatarGroup, the size default of the avatars inside it, and whether
 *  it was chosen (a prop or a ThemeProvider default) or is the group's built-in size */
export const AvatarGroupContext = createContext<PassedSize | null>(null);

export function useAvatarGroupSize(): PassedSize | null {
  return useContext(AvatarGroupContext);
}
