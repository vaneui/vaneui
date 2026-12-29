import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { AccordionContentProps } from "./AccordionPartProps";
import type { AccordionContentTheme } from "./AccordionTheme";
import { DirectionClassMapper } from "../theme/layout";
import { GapClassMapper, PxClassMapper, PyClassMapper } from "../theme/size";
import { ACCORDION_CONTENT_CATEGORIES } from "./AccordionCategories";
import { accordionContentDefaults } from "./accordionContentDefaults";

// Around an item's children: padded like the summary, but with no top padding (rules.css).
export const defaultAccordionContentTheme = new ComponentTheme<AccordionContentProps, AccordionContentTheme>(
  "div",
  "vane-accordion-content",
  {
    size: {
      px: new PxClassMapper(),
      py: new PyClassMapper(),
      gap: new GapClassMapper(),
    },
    layout: {
      ...defaultLayoutClassMappers,
      flexDirection: new DirectionClassMapper(),
    },
  },
  accordionContentDefaults,
  ACCORDION_CONTENT_CATEGORIES,
  undefined,
  'layout'
);
