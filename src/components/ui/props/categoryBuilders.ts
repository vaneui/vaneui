// Category building blocks shared by keys.ts and component-specific category files.

export const LAYOUT_CORE = ['size', 'hide', 'show', 'skeleton', 'items', 'justify', 'position', 'display', 'overflow'] as const;
export const LAYOUT_FLEX = ['wrap', 'gap', 'flexDirection', 'flex', 'shrink'] as const;
// Per-item cross-axis alignment (align-self). Opt-in per component (not part of
// LAYOUT_CORE) so a child can override its parent's align-items.
export const ALIGN_SELF = ['alignSelf'] as const;
// Per-item inline-axis alignment within a grid area (justify-self). Opt-in.
export const JUSTIFY_SELF = ['justifySelf'] as const;
export const PADDING = ['padding'] as const;
export const MARGIN = ['margin'] as const;
export const BREAKPOINT = ['breakpoint'] as const;
export const VISUAL_CORE = ['appearance'] as const;
export const BORDER = ['border'] as const;
export const VISUAL_DECORATION = ['shadow', 'ring', 'focusVisible'] as const;
// Excludes focusVisible (not relevant for non-interactive layout elements)
export const VISUAL_DECORATION_LAYOUT = ['shadow', 'ring'] as const;
export const SHAPE = ['shape'] as const;
export const TEXT_ALIGN = ['textAlign'] as const;
export const FONT_FAMILY = ['fontFamily'] as const;
export const TRUNCATE = ['truncate'] as const;
export const TYPOGRAPHY_STYLE_CORE = ['fontWeight', 'fontStyle', 'textDecoration', 'textTransform', 'fontFamily'] as const;
export const TYPOGRAPHY_STYLE = [...TYPOGRAPHY_STYLE_CORE, ...TEXT_ALIGN, ...TRUNCATE] as const;
export const LIST_STYLE = ['listStyle'] as const;
export const LIST_POSITION = ['listPosition'] as const;
export const GAP = ['gap'] as const;
export const VARIANT = ['variant'] as const;
export const TRANSPARENT = ['transparent'] as const;
export const RESPONSIVE = ['responsiveSizing'] as const;
export const WIDTH = ['width', 'responsiveWidth'] as const;
export const COMMON_MODIFIERS = [...TRANSPARENT, ...RESPONSIVE] as const;

export const CURSOR = ['cursor'] as const;
export const TRANSITION = ['transition'] as const;
export const WHITESPACE = ['whitespace'] as const;
export const WORD_BREAK = ['wordBreak'] as const;
export const HEIGHT = ['height'] as const;
export const STATUS = ['validity'] as const;
export const DISABLED = ['disabled'] as const;
export const READONLY = ['readOnly'] as const;
export const ORIENTATION = ['orientation'] as const;
export const PLACEMENT = ['placement'] as const;
export const MIN_WIDTH = ['constrainWidth'] as const;
export const MAX_HEIGHT = ['clampHeight'] as const;
export const INHERIT_SIZE = ['inheritSize'] as const;
export const INHERIT_COLOR = ['inheritColor'] as const;
export const INHERIT_BG = ['inheritBg'] as const;
export const INHERIT_BORDER = ['inheritBorder'] as const;
export const CONTROL = ['control'] as const;
export const POINTER_EVENTS = ['pointerEvents'] as const;
export const DIVIDED = ['divided'] as const;
export const STRONG_BORDER = ['strongBorder'] as const;
export const INDICATOR = ['indicator'] as const;
export const RESIZE = ['resize'] as const;
export const AUTOSIZE = ['autosize'] as const;
export const ASPECT = ['aspect'] as const;
export const SR_ONLY = ['srOnly'] as const;
export const DOT = ['dot'] as const;
export const STRIPED = ['striped'] as const;
export const HOVERABLE = ['hoverable'] as const;
export const SCROLL_HIGHLIGHT = ['scrollHighlight'] as const;
export const SCROLL_PROGRESS = ['scrollProgress'] as const;
export const SCROLL_SHADOW = ['scrollShadow'] as const;
export const SCROLL_FADE = ['scrollFade'] as const;
export const GLIDE = ['glide'] as const;
export const MULTIPLE = ['multiple'] as const;
// Grid2-6: keep the column count at every width, or fit the columns to the grid's own width
export const GRID_COLUMNS = ['gridColumns'] as const;
// Table cells: vertical-align, set once on the table, a section or a row
export const VERTICAL_ALIGN = ['verticalAlign'] as const;
// Digit spacing (inherited): tabular or proportional figures
export const FONT_VARIANT_NUMERIC = ['fontVariantNumeric'] as const;
// Flex/grid item min-width: 0, so the box can shrink below its content
export const MIN_W = ['minW'] as const;
// Minimum height of a box: minHDvh fills the visible viewport at least (min-h-dvh)
export const MIN_H = ['minH'] as const;
// Line breaking of headings and short text: balanced or pretty wrapping (text-wrap)
export const TEXT_WRAP = ['textWrap'] as const;
// Text roles: one prop that stands for the props of a use of body text (lead, label, caption, metric)
export const TEXT_ROLE = ['textRole'] as const;

export const LAYOUT_FULL = [...LAYOUT_CORE, ...LAYOUT_FLEX] as const;
export const VISUAL_FULL = [...VISUAL_CORE, ...BORDER, ...VISUAL_DECORATION, ...SHAPE] as const;
export const VISUAL_LAYOUT = [...VISUAL_CORE, ...BORDER, ...VISUAL_DECORATION_LAYOUT, ...SHAPE] as const;
export const TYPOGRAPHY_FULL = [...TYPOGRAPHY_STYLE] as const;

// UI Element Categories (Code, Badge, Chip, Button)

export const UI_ELEMENT_CATEGORIES = [
  ...LAYOUT_FULL,
  ...VISUAL_FULL,
  ...TYPOGRAPHY_STYLE_CORE,
  ...TEXT_ALIGN,
  ...PADDING,
  ...VARIANT,
  ...CURSOR,
  ...TRANSITION,
  ...WHITESPACE,
  ...WORD_BREAK,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...DISABLED,
  ...INHERIT_SIZE,
] as const;

export const BADGE_CATEGORIES = [...UI_ELEMENT_CATEGORIES, ...DOT, ...FONT_VARIANT_NUMERIC] as const;
export const CHIP_CATEGORIES = UI_ELEMENT_CATEGORIES;
// Code adds truncate and minW0, for a long key or URL in a Row that ends in an ellipsis
export const CODE_CATEGORIES = [...UI_ELEMENT_CATEGORIES, ...TRUNCATE, ...MIN_W] as const;
export const KBD_CATEGORIES = UI_ELEMENT_CATEGORIES;
export const MARK_CATEGORIES = [...UI_ELEMENT_CATEGORIES, ...SCROLL_HIGHLIGHT] as const;
export const BUTTON_CATEGORIES = UI_ELEMENT_CATEGORIES;

export const ICON_CATEGORIES = [
  'size', 'appearance', 'variant', 'display', 'hide', 'show', 'skeleton', 'items', 'justify',
  'position', 'shape', 'padding', 'border', 'ring', 'shadow',
  'width', 'responsiveWidth', 'height', 'shrink', 'transition', 'transparent',
] as const;

// Grid excludes breakpoint/shadow/ring/textAlign — no corresponding mappers on a grid container.
// Wrap in a Card/Section if needed.
const LAYOUT_BOX_CATEGORIES = [
  ...LAYOUT_FULL,
  ...PADDING,
  ...MARGIN,
  ...VISUAL_CORE,
  ...BORDER,
  ...STRONG_BORDER,
  ...SHAPE,
  ...VARIANT,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...POINTER_EVENTS,
  ...WHITESPACE,
  ...MIN_W,
  ...MIN_H,
  ...FONT_VARIANT_NUMERIC,
] as const;

export const GRID_CATEGORIES = [...LAYOUT_BOX_CATEGORIES, ...DIVIDED, ...GRID_COLUMNS] as const;

// Container is a flex column wrapper — supports breakpoint/shadow/ring/textAlign (unlike Grid).
export const CONTAINER_CATEGORIES = [
  ...LAYOUT_BOX_CATEGORIES,
  ...BREAKPOINT,
  ...VISUAL_DECORATION_LAYOUT,
  ...TEXT_ALIGN,
  ...SCROLL_SHADOW,
] as const;

// Adds `focusVisible` (excluded from VISUAL_DECORATION_LAYOUT by default) so
// Row/Stack can render a keyboard focus ring when href turns the tag into <a>.
// Col mirrors this in its own COL_CATEGORIES.
export const RESPONSIVE_LAYOUT_CATEGORIES = [
  ...LAYOUT_FULL,
  ...BREAKPOINT,
  ...PADDING,
  ...MARGIN,
  ...VISUAL_LAYOUT,
  ...STRONG_BORDER,
  ...VARIANT,
  ...WIDTH,
  ...HEIGHT,
  ...COMMON_MODIFIERS,
  ...TEXT_ALIGN,
  ...POINTER_EVENTS,
  ...WHITESPACE,
  ...ASPECT,
  ...SCROLL_SHADOW,
  ...SCROLL_FADE,
  ...MIN_W,
  ...MIN_H,
  ...CURSOR,
  ...FONT_VARIANT_NUMERIC,
  'focusVisible',
] as const;

// Stack and Row add `divided`: 1px lines between the children instead of the gap.
export const STACK_CATEGORIES = [...RESPONSIVE_LAYOUT_CATEGORIES, ...DIVIDED] as const;
// Row adds `glide`: one pill slides between its NavLinks. Col mirrors both in COL_CATEGORIES.
export const ROW_CATEGORIES = [...RESPONSIVE_LAYOUT_CATEGORIES, ...GLIDE, ...DIVIDED] as const;

/** @deprecated Use UI_ELEMENT_CATEGORIES */
export const INTERACTIVE_CATEGORIES = UI_ELEMENT_CATEGORIES;
/** @deprecated Use CONTAINER_CATEGORIES */
export const BASIC_LAYOUT_CATEGORIES = CONTAINER_CATEGORIES;
/** @deprecated Use RESPONSIVE_LAYOUT_CATEGORIES */
export const FLEX_LAYOUT_CATEGORIES = RESPONSIVE_LAYOUT_CATEGORIES;
