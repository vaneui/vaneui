import {
  LAYOUT_FULL,
  PADDING,
  MARGIN,
  VISUAL_LAYOUT,
  VARIANT,
  BREAKPOINT,
  WIDTH,
  MAX_W,
  HEIGHT,
  COMMON_MODIFIERS,
  TEXT_ALIGN,
  CONTROL,
} from "../props/categoryBuilders";

/** A column's categories without `focusVisible`, since a Field is never a link. */
export const FIELD_CATEGORIES = [
  ...LAYOUT_FULL,
  ...PADDING,
  ...MARGIN,
  ...VISUAL_LAYOUT,
  ...VARIANT,
  ...BREAKPOINT,
  ...WIDTH,
  ...MAX_W,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...TEXT_ALIGN,
  ...CONTROL,
] as const;
