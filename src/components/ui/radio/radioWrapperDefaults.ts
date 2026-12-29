import type { RadioProps } from "./RadioProps";

/** Default props for Radio wrapper component */
export const radioWrapperDefaults: Partial<RadioProps> = {
  md: true,
  accent: true,
  inlineGrid: true,
  itemsCenter: true,
  justifyCenter: true,
  filled: true,
  // on the first line of a long label, not in the middle of it
  alignSelfStart: true,
};
