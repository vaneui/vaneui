import type { PopupProps } from "../popup/PopupProps";

/** Default props for MenuPopup (popup container used inside menus) */
export const menuPopupDefaults: Partial<PopupProps> = {
  md: true,
  fixed: true,
  flex: true,
  column: true,
  noGap: true,
  squircle: true,
  shadow: true,
  border: true,
  noInsetRing: true,
  primary: true,
  outline: true,
  wFit: true,
  fontSans: true,
  constrainWidth: true,
  placeBottomStart: true,
  // a long menu fades out at the edge it scrolls past
  scrollFade: true,
};
