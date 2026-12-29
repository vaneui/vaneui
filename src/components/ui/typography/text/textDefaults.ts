import type { TypographyProps } from "../common";

/** Default props for Text component */
export const textDefaults: Partial<TypographyProps> = {
  md: true,
  wFit: true,
  fontSans: true,
  textStart: true,
  outline: true,
  inheritAppearance: true,
  // without the browser's margin; the margin props bring one back
  noMargin: true,
};
