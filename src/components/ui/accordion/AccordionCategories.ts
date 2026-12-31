import {
  LAYOUT_CORE,
  MARGIN,
  VISUAL_LAYOUT,
  STRONG_BORDER,
  VARIANT,
  WIDTH,
  MAX_W,
  HEIGHT,
  TRANSPARENT,
  DISABLED,
  MULTIPLE,
  RESPONSIVE,
} from "../props/categoryBuilders";

/** Categories of the Accordion (`<div>`). No padding: the items have it. `multiple` is read by the component. */
export const ACCORDION_CATEGORIES = [
  ...LAYOUT_CORE,
  'flexDirection',
  ...MARGIN,
  ...VISUAL_LAYOUT,
  ...STRONG_BORDER,
  ...VARIANT,
  ...WIDTH,
  ...MAX_W,
  ...HEIGHT,
  ...TRANSPARENT,
  ...MULTIPLE,
] as const;

/** Categories for an AccordionItem (`<details>`) */
export const ACCORDION_ITEM_CATEGORIES = [...LAYOUT_CORE, ...DISABLED] as const;

/** Categories of an item's row (`<summary>`). `responsiveSizing` steps its inline padding down, as on a Card. */
export const ACCORDION_SUMMARY_CATEGORIES = [
  ...LAYOUT_CORE,
  'gap',
  'padding',
  ...RESPONSIVE,
  'fontWeight',
  'fontFamily',
  'cursor',
  'transition',
  'focusVisible',
] as const;

/** Categories for the content wrapper of an item (its inline inset steps down like the summary's) */
export const ACCORDION_CONTENT_CATEGORIES = [...LAYOUT_CORE, 'gap', 'padding', ...RESPONSIVE, 'flexDirection'] as const;

/** Categories for the chevron at the end of the summary */
export const ACCORDION_CHEVRON_CATEGORIES = ['display', 'items', 'shrink'] as const;
