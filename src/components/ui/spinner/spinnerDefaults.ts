import type { SpinnerProps } from "./SpinnerProps";

/** Default props for Spinner component */
export const spinnerDefaults: Partial<SpinnerProps> = {
  md: true,
  inlineBlock: true,
  noMargin: true,
  // the color around it, so it reads on a filled Button or Badge
  inheritAppearance: true,
  outline: true,
};
