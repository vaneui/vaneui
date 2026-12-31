import {
  TYPOGRAPHY_FULL,
  LAYOUT_CORE,
  VISUAL_CORE,
  VARIANT,
  WIDTH,
  MAX_W,
  HEIGHT,
  RESPONSIVE,
  COMMON_MODIFIERS,
  LIST_STYLE,
  LIST_POSITION,
  GAP,
  PADDING,
  MARGIN,
  INHERIT_SIZE,
  INHERIT_COLOR,
  INHERIT_BG,
  BORDER,
  WHITESPACE,
  WORD_BREAK,
  SR_ONLY,
  FONT_VARIANT_NUMERIC,
  TEXT_WRAP,
  TEXT_ROLE,
} from "../../props/categoryBuilders";

/** Cursor appearance property */
const CURSOR = ['cursor'] as const;
/** Letter spacing property for text tracking */
const LETTER_SPACING = ['letterSpacing'] as const;

/** Without `transparent`: a `filled` Text or title gets its background from rules.css, not from a class. */
export const INLINE_TYPOGRAPHY_CATEGORIES = [
  ...TYPOGRAPHY_FULL,
  ...TEXT_WRAP,
  ...FONT_VARIANT_NUMERIC,
  ...LAYOUT_CORE,
  // flex1 / noShrink for a text that shares a Row with other items
  'flex',
  'shrink',
  ...VISUAL_CORE,
  ...MARGIN,
  ...VARIANT,
  ...CURSOR,
  ...LETTER_SPACING,
  ...WHITESPACE,
  ...WORD_BREAK,
  ...WIDTH,
  ...HEIGHT,
  ...RESPONSIVE,
  ...INHERIT_SIZE,
  ...INHERIT_COLOR,
  ...SR_ONLY,
] as const;

/** The above plus a maximum width, which does nothing on an inline Link. */
export const TYPOGRAPHY_CATEGORIES = [
  ...INLINE_TYPOGRAPHY_CATEGORIES,
  ...MAX_W,
] as const;

/** Typography plus the text roles, which ComponentTheme turns into other props (TEXT_ROLES). */
export const TEXT_CATEGORIES = [
  ...TYPOGRAPHY_CATEGORIES,
  ...TEXT_ROLE,
] as const;

/** Typography plus `border`, for the accent of `borderStart`. */
export const BLOCKQUOTE_CATEGORIES = [
  ...TYPOGRAPHY_CATEGORIES,
  ...BORDER,
] as const;

/** Typography plus markers, gap, indent and background. ListItem has a list of its own, as it handles fewer. */
export const LIST_CATEGORIES = [
  ...TYPOGRAPHY_FULL,
  ...FONT_VARIANT_NUMERIC,
  ...LIST_STYLE,
  ...LIST_POSITION,
  ...GAP,
  ...LAYOUT_CORE,
  ...VISUAL_CORE,
  ...PADDING,
  ...VARIANT,
  ...WHITESPACE,
  ...WORD_BREAK,
  ...WIDTH,
  ...MAX_W,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...INHERIT_SIZE,
  ...INHERIT_COLOR,
  ...INHERIT_BG,
] as const;
