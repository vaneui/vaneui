import type { TypographyProps } from "../common";

/** Default props for the Blockquote cite source line */
export const blockquoteCiteDefaults: Partial<TypographyProps> = {
  md: true,
  fontSans: true,
  outline: true,
  // on a line of its own, without the browser's italics
  tertiary: true,
  block: true,
  notItalic: true,
};
