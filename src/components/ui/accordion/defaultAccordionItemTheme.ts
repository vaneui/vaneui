import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { AccordionItemProps } from "./AccordionItemProps";
import type { AccordionItemTheme } from "./AccordionTheme";
import { DisabledClassMapper } from "../theme/appearance";
import { FontSizeClassMapper } from "../theme/size";
import { ACCORDION_ITEM_CATEGORIES } from "./AccordionCategories";
import { accordionItemDefaults } from "./accordionItemDefaults";

// A native <details>: the browser owns the open state, the keyboard and find-in-page. It sets
// the text size of the item (the parts follow their own size too). The divider above it and the opening animation are in rules.css.
export const defaultAccordionItemTheme = new ComponentTheme<AccordionItemProps, AccordionItemTheme>(
  "details",
  "vane-accordion-item",
  {
    size: {
      text: new FontSizeClassMapper(),
    },
    layout: defaultLayoutClassMappers,
    appearance: {
      disabled: new DisabledClassMapper(),
    },
  },
  accordionItemDefaults,
  ACCORDION_ITEM_CATEGORIES,
  undefined,
  'layout'
);
