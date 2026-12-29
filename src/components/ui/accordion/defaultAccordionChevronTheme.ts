import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { AccordionChevronProps } from "./AccordionPartProps";
import type { AccordionChevronTheme } from "./AccordionTheme";
import { ShrinkClassMapper } from "../theme/layout";
import { ACCORDION_CHEVRON_CATEGORIES } from "./AccordionCategories";
import { accordionChevronDefaults } from "./accordionChevronDefaults";
import { accordionChevronIcon } from "./accordionChevronIcon";

// Hidden from assistive technology, since <details> has the state itself. It turns while open (rules.css).
export const defaultAccordionChevronTheme = new ComponentTheme<AccordionChevronProps, AccordionChevronTheme>(
  "span",
  "vane-accordion-chevron",
  {
    chevronElement: accordionChevronIcon,
    layout: {
      ...defaultLayoutClassMappers,
      shrink: new ShrinkClassMapper(),
    },
  },
  accordionChevronDefaults,
  ACCORDION_CHEVRON_CATEGORIES,
  undefined,
  'layout'
);
