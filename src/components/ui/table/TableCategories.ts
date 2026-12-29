import {
  VISUAL_CORE,
  VARIANT,
  BORDER,
  WIDTH,
  MARGIN,
  TEXT_ALIGN,
  FONT_FAMILY,
  RESPONSIVE,
  STRIPED,
  HOVERABLE,
  VERTICAL_ALIGN,
  FONT_VARIANT_NUMERIC,
} from "../props/categoryBuilders";

/** Categories of the Table itself. No `shape`: corners do nothing with collapsed borders. */
export const TABLE_CATEGORIES = [
  'size',
  ...VISUAL_CORE,
  ...VARIANT,
  ...BORDER,
  ...WIDTH,
  ...MARGIN,
  ...TEXT_ALIGN,
  ...FONT_FAMILY,
  'hide', 'show', 'skeleton',
  ...RESPONSIVE,
  ...STRIPED,
  ...HOVERABLE,
  ...VERTICAL_ALIGN,
  ...FONT_VARIANT_NUMERIC,
] as const;
