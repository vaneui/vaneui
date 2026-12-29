import type { PopupProps } from "../popup/PopupProps";

/** Small and filled in ink, so that it reads as a label and not as a panel. */
export const tooltipDefaults: Partial<PopupProps> = {
  sm: true,
  fixed: true,
  flex: true,
  column: true,
  noGap: true,
  squircle: true,
  shadow: true,
  noBorder: true,
  noInsetRing: true,
  primary: true,
  filled: true,
  wFit: true,
  fontSans: true,
  placeTop: true,
};
