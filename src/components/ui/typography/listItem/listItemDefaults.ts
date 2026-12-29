import type { TypographyProps } from "../common";

/** No size, so an item takes its List's; an explicit size wins. */
export const listItemDefaults: Partial<TypographyProps> = {
  outline: true,
  fontSans: true,
};
