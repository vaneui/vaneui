import {
  TYPOGRAPHY_FULL,
  LAYOUT_FULL,
  VISUAL_CORE,
  BORDER,
  VISUAL_DECORATION_LAYOUT,
  VARIANT,
  CURSOR,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
  DISABLED,
  SR_ONLY,
} from "../props/categoryBuilders";

const LABEL_CATEGORIES_RAW = [
  ...TYPOGRAPHY_FULL,
  ...LAYOUT_FULL,
  ...VISUAL_CORE,
  ...BORDER,
  ...VISUAL_DECORATION_LAYOUT,
  ...VARIANT,
  ...CURSOR,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...DISABLED,
  ...SR_ONLY,
] as const;

/** No `transparent`, since a Label paints no background. */
export const LABEL_CATEGORIES =
  LABEL_CATEGORIES_RAW.filter(c => c !== 'transparent') as readonly Exclude<typeof LABEL_CATEGORIES_RAW[number], 'transparent'>[];
