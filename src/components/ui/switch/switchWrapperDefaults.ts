import type { SwitchProps } from "./SwitchProps";

/** Default props for Switch wrapper component */
export const switchWrapperDefaults: Partial<SwitchProps> = {
  md: true,
  accent: true,
  inlineGrid: true,
  itemsCenter: true,
  justifyCenter: true,
  filled: true,
  // In the middle of the row: the track is shorter than a line of text.
  alignSelfCenter: true,
};
