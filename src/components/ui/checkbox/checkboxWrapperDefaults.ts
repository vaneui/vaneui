import type { CheckboxProps } from "./CheckboxProps";

/** Default props for Checkbox wrapper component */
export const checkboxWrapperDefaults: Partial<CheckboxProps> = {
  md: true,
  accent: true,
  inlineGrid: true,
  itemsCenter: true,
  justifyCenter: true,
  filled: true,
  // on the first line of a long label, not in the middle of it
  alignSelfStart: true,
};
