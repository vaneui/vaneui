import { VISUAL_CORE, VARIANT, COMMON_MODIFIERS, VERTICAL_ALIGN } from "../props/categoryBuilders";

/** Categories for the Tbody (`<tbody>`) grouping wrapper. */
export const TBODY_CATEGORIES = [
  'size',
  ...VISUAL_CORE,
  ...VARIANT,
  'hide', 'show', 'skeleton',
  ...COMMON_MODIFIERS,
  ...VERTICAL_ALIGN,
] as const;
