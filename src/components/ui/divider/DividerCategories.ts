import {
  LAYOUT_CORE,
  VISUAL_CORE,
  PADDING,
  VARIANT,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
  ORIENTATION,
  ALIGN_SELF,
} from "../props/categoryBuilders";

/** Categories for divider components with basic layout and visual properties */
export const DIVIDER_CATEGORIES = [
  ...LAYOUT_CORE,
  ...VISUAL_CORE,
  ...PADDING,
  ...VARIANT,
  ...ORIENTATION,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  // a vertical line is as tall as its Row, unless one of these places it
  ...ALIGN_SELF,
  // flex1 fills the free room of a Row, next to a label or a date
  'flex',
  'shrink',
] as const;
