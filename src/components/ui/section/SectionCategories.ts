import {
  LAYOUT_FULL,
  VISUAL_LAYOUT,
  PADDING,
  MARGIN,
  BREAKPOINT,
  VARIANT,
  WIDTH,
  HEIGHT,
  TEXT_ALIGN,
  COMMON_MODIFIERS,
  STRONG_BORDER,
  POINTER_EVENTS,
  WHITESPACE,
  SCROLL_SHADOW,
} from "../props/categoryBuilders";

/** Categories for section layout components with full responsive support */
export const SECTION_CATEGORIES = [...LAYOUT_FULL, ...VISUAL_LAYOUT, ...STRONG_BORDER, ...PADDING, ...MARGIN, ...BREAKPOINT, ...VARIANT, ...WIDTH, ...HEIGHT, ...TEXT_ALIGN, ...COMMON_MODIFIERS, ...POINTER_EVENTS, ...WHITESPACE, ...SCROLL_SHADOW] as const;
