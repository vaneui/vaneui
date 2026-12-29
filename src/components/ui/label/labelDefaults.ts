import type { LabelProps } from "./LabelProps";

/** Default props for Label component */
export const labelDefaults: Partial<LabelProps> = {
  sm: true,
  flex: true,
  // above the field; for a control and its text on one line use <Label row itemsCenter>
  column: true,
  itemsStart: true,
  gap: true,
  fontSans: true,
  fontMedium: true,
  outline: true,
  inheritAppearance: true,
  cursorDefault: true,
};
