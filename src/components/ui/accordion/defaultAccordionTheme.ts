import { ComponentTheme, defaultSizedLayoutClassMappers, bgAppearance, textAppearance, borderAppearance, ringAppearance, shadowAppearance } from "../theme/common";
import type { AccordionProps } from "./AccordionProps";
import type { AccordionTheme } from "./AccordionTheme";
import { StrongBorderClassMapper } from "../theme/appearance";
import { BorderClassMapper, DirectionClassMapper, RadiusClassMapper, RingClassMapper, MultipleClassMapper } from "../theme/layout";
import { MarginClassMapper } from "../theme/size";
import { ACCORDION_CATEGORIES } from "./AccordionCategories";
import { accordionDefaults } from "./accordionDefaults";

// The surface the items sit in: a Card split into rows. It paints the background, border and
// corners (they follow the size, like a Card's); the items add the dividers between them.
export const defaultAccordionTheme = new ComponentTheme<AccordionProps, AccordionTheme>(
  "div",
  "vane-accordion",
  {
    size: {
      margin: new MarginClassMapper(),
    },
    layout: {
      ...defaultSizedLayoutClassMappers,
      border: new BorderClassMapper(),
      ring: new RingClassMapper(),
      radius: new RadiusClassMapper(),
      flexDirection: new DirectionClassMapper(),
      multiple: new MultipleClassMapper(),
    },
    appearance: {
      background: bgAppearance,
      text: textAppearance,
      border: borderAppearance,
      strongBorder: new StrongBorderClassMapper(),
      ring: ringAppearance,
      shadow: shadowAppearance,
    },
  },
  accordionDefaults,
  ACCORDION_CATEGORIES,
  undefined,
  'layout'
);
