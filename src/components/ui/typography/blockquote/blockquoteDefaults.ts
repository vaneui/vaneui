import type { TypographyProps } from "../common";
import type { BorderProps } from "../../props";

/** Default props for Blockquote component */
export const blockquoteDefaults: Partial<TypographyProps & BorderProps> = {
  md: true,
  wFull: true,
  fontSans: true,
  // the reading start, as for the accent border
  textStart: true,
  outline: true,
  inheritAppearance: true,
  // The accent, 3px wide through --bw-s; `noBorder` turns it off.
  borderStart: true,
  // without the browser's margin; the margin props bring one back
  noMargin: true,
};
