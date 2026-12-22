import type { ChipProps } from "./ChipProps";

/** Default props for Chip component */
export const chipDefaults: Partial<ChipProps> = {
  md: true,
  inlineFlex: true,
  itemsCenter: true,
  outline: true,
  secondary: true,
  squircle: true,
  fontSans: true,
  // 500, like the text of every control and token (Button, Badge, Kbd)
  fontMedium: true,
  noShadow: true,
  padding: true,
  gap: true,
  insetRing: true,
  transition: true,
  whitespaceNowrap: true,
  wFit: true,
  hFit: true,
};
