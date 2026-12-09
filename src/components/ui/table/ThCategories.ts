import {
  VISUAL_CORE,
  VARIANT,
  BORDER,
  PADDING,
  TEXT_ALIGN,
  WIDTH,
  HEIGHT,
  RESPONSIVE,
  VERTICAL_ALIGN,
  FONT_VARIANT_NUMERIC,
} from "../props/categoryBuilders";

/** Categories for the Th (`<th>`) header cell. */
export const TH_CATEGORIES = [
  'size',
  ...VISUAL_CORE,
  ...VARIANT,
  ...BORDER,
  ...PADDING,
  ...TEXT_ALIGN,
  'fontWeight',
  ...WIDTH,
  ...HEIGHT,
  ...RESPONSIVE,
  ...VERTICAL_ALIGN,
  ...FONT_VARIANT_NUMERIC,
] as const;
