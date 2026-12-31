import {
  LAYOUT_CORE,
  VISUAL_CORE,
  BORDER,
  VISUAL_DECORATION,
  SHAPE,
  VARIANT,
  WIDTH,
  MAX_W,
  HEIGHT,
  COMMON_MODIFIERS,
  ASPECT,
} from "../props/categoryBuilders";

/** Object fit property for images/videos */
export const OBJECT_FIT = ['objectFit'] as const;

/** Categories for image media components */
export const IMG_CATEGORIES = [...LAYOUT_CORE, 'shrink', ...VISUAL_CORE, ...BORDER, ...VISUAL_DECORATION, ...SHAPE, ...VARIANT, ...OBJECT_FIT, ...ASPECT, ...WIDTH, ...MAX_W, ...HEIGHT, ...COMMON_MODIFIERS] as const;
