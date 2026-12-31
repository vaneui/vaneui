import type { IconButtonProps } from "./IconButtonProps";

/** Default props for IconButton component */
export const iconButtonDefaults: Partial<IconButtonProps> = {
  // as a Button, so that the two are equally tall side by side
  sm: true,
  inlineFlex: true,
  itemsCenter: true,
  justifyCenter: true,
  outline: true,
  primary: true,
  squircle: true,
  // 500, like a Button: a text or a number in an IconButton has a Button's weight
  fontMedium: true,
  noBorder: true,
  padding: true,
  insetRing: true,
  focusVisible: true,
  cursorPointer: true,
  transition: true,
  // a definite width: with auto, a column that stretches its items would make a bar of the square
  wFit: true,
  hFit: true,
  aspectSquare: true,
};
