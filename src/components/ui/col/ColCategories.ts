import {
  LAYOUT_FULL,
  PADDING,
  MARGIN,
  VISUAL_LAYOUT,
  VARIANT,
  BREAKPOINT,
  WIDTH,
  HEIGHT,
  COMMON_MODIFIERS,
  TEXT_ALIGN,
  STRONG_BORDER,
  POINTER_EVENTS,
  WHITESPACE,
  ASPECT,
  SCROLL_SHADOW,
  SCROLL_FADE,
  GLIDE,
} from "../props/categoryBuilders";

/** Categories for column layout components. Adds `focusVisible` so Col can
 * render a keyboard focus ring when href turns the tag into <a>, and `glide`
 * for a pill that slides between its NavLinks. */
export const COL_CATEGORIES = [
  ...LAYOUT_FULL,
  ...PADDING,
  ...MARGIN,
  ...VISUAL_LAYOUT,
  ...STRONG_BORDER,
  ...VARIANT,
  ...BREAKPOINT,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...TEXT_ALIGN,
  ...POINTER_EVENTS,
  ...WHITESPACE,
  ...ASPECT,
  ...SCROLL_SHADOW,
  ...SCROLL_FADE,
  ...GLIDE,
  'focusVisible',
] as const;
