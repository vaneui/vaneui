import { VISUAL_CORE, VARIANT, COMMON_MODIFIERS, VERTICAL_ALIGN } from "../props/categoryBuilders";

/** Categories for the Thead (`<thead>`) grouping wrapper. */
export const THEAD_CATEGORIES = [
  'size',
  ...VISUAL_CORE,
  ...VARIANT,
  'hide', 'show', 'skeleton',
  ...COMMON_MODIFIERS,
  ...VERTICAL_ALIGN,
] as const;
