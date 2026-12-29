import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { AccordionItemProps } from "./AccordionItemProps";
import type { AccordionItemTheme } from "./AccordionTheme";
import { DisabledVisualClassMapper } from "../theme/appearance";
import { FontSizeClassMapper } from "../theme/size";
import { ACCORDION_ITEM_CATEGORIES } from "./AccordionCategories";
import { accordionItemDefaults } from "./accordionItemDefaults";

// A native <details>. A disabled one keeps the pointer for its cursor; AccordionItem cancels the click.
export const defaultAccordionItemTheme = new ComponentTheme<AccordionItemProps, AccordionItemTheme>(
  "details",
  "vane-accordion-item",
  {
    size: {
      text: new FontSizeClassMapper(),
    },
    layout: defaultLayoutClassMappers,
    appearance: {
      disabled: new DisabledVisualClassMapper(),
    },
  },
  accordionItemDefaults,
  ACCORDION_ITEM_CATEGORIES,
  undefined,
  'layout'
);
