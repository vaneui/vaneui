import {
  LAYOUT_CORE,
  MARGIN,
  VISUAL_LAYOUT,
  STRONG_BORDER,
  VARIANT,
  WIDTH,
  HEIGHT,
  TRANSPARENT,
  DISABLED,
  MULTIPLE,
  RESPONSIVE,
} from "../props/categoryBuilders";

/** Categories for the Accordion group (`<div>`): the surface the items sit in. It has no padding,
 *  the items own it; its size, appearance and variant reach the items through the cascade and a
 *  context. `multiple` is read by the component (it decides whether the items share a `name`). */
export const ACCORDION_CATEGORIES = [
  ...LAYOUT_CORE,
  'flexDirection',
  ...MARGIN,
  ...VISUAL_LAYOUT,
  ...STRONG_BORDER,
  ...VARIANT,
  ...WIDTH,
  ...HEIGHT,
  ...TRANSPARENT,
  ...MULTIPLE,
] as const;

/** Categories for an AccordionItem (`<details>`) */
export const ACCORDION_ITEM_CATEGORIES = [...LAYOUT_CORE, ...DISABLED] as const;

/** Categories for the clickable row of an item (`<summary>`). `responsiveSizing` steps its inline
 *  inset down with the viewport, like a Card's. */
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
