import { LAYOUT_CORE, VISUAL_CORE, VARIANT, SHAPE, PADDING, MARGIN, WIDTH, TYPOGRAPHY_STYLE_CORE } from "../props/categoryBuilders";

/** Categories of the track. They reach the segments too, while the track stays neutral. */
export const SEGMENTED_CONTROL_CATEGORIES = [
  ...LAYOUT_CORE,
  ...VISUAL_CORE,
  ...VARIANT,
  ...SHAPE,
  ...PADDING,
  ...MARGIN,
  ...WIDTH,
] as const;

/** Categories for one segment (a `<label>` around a native radio) */
export const SEGMENTED_CONTROL_ITEM_CATEGORIES = [
  ...LAYOUT_CORE,
  ...VISUAL_CORE,
  ...VARIANT,
  ...SHAPE,
  ...PADDING,
  'gap',
  ...TYPOGRAPHY_STYLE_CORE,
  'cursor',
  'transition',
  'whitespace',
  'disabled',
] as const;
