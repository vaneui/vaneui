import { VISUAL_CORE, VARIANT, COMMON_MODIFIERS, VERTICAL_ALIGN } from "../props/categoryBuilders";

/** Categories for the Tfoot (`<tfoot>`) grouping wrapper. */
export const TFOOT_CATEGORIES = [
  'size',
  ...VISUAL_CORE,
  ...VARIANT,
  'hide', 'show', 'skeleton',
  ...COMMON_MODIFIERS,
  ...VERTICAL_ALIGN,
] as const;
