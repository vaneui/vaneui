import type { ImgProps } from "./ImgProps";

/** Default props for Img component */
export const imgDefaults: Partial<ImgProps> = {
  md: true,
  squircle: true,
  objectCover: true,
  // without a variant an appearance does not reach the border color
  outline: true,
};
