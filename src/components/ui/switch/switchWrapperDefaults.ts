import type { SwitchProps } from "./SwitchProps";

/** Default props for Switch wrapper component */
export const switchWrapperDefaults: Partial<SwitchProps> = {
  md: true,
  accent: true,
  inlineGrid: true,
  itemsCenter: true,
  justifyCenter: true,
  filled: true,
  // Centre the track on the row: a Switch sits at the end of a settings row or next to
  // a one-line label, and the track is shorter than a line of text.
  alignSelfCenter: true,
};
