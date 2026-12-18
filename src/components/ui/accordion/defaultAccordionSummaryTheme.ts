import { ComponentTheme, defaultLayoutClassMappers, focusVisibleAppearance } from "../theme/common";
import type { AccordionSummaryProps } from "./AccordionPartProps";
import type { AccordionSummaryTheme } from "./AccordionTheme";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { CursorClassMapper, FocusVisibleClassMapper, TransitionClassMapper } from "../theme/layout";
import { FontSizeClassMapper, GapClassMapper, PxClassMapper, PyClassMapper } from "../theme/size";
import { FontFamilyClassMapper, FontWeightClassMapper } from "../theme/typography";
import { bgConsumerClasses } from "../classes/appearanceClasses";
import { ACCORDION_SUMMARY_CATEGORIES } from "./AccordionCategories";
import { accordionSummaryDefaults } from "./accordionSummaryDefaults";

// The row that toggles the item. It takes the Accordion's text color and shows the hover tint of
// the Accordion's appearance and variant (--bg-hover-color); its inset and text size follow the
// size (rules.css), and the native marker is hidden there.
export const defaultAccordionSummaryTheme = new ComponentTheme<AccordionSummaryProps, AccordionSummaryTheme>(
  "summary",
  "vane-accordion-summary",
  {
    size: {
      px: new PxClassMapper(),
      py: new PyClassMapper(),
      gap: new GapClassMapper(),
      text: new FontSizeClassMapper(),
    },
    layout: {
      ...defaultLayoutClassMappers,
      cursor: new CursorClassMapper(),
      transition: new TransitionClassMapper(),
      focusVisible: new FocusVisibleClassMapper(),
    },
    appearance: {
      background: new SimpleConsumerClassMapper({ hover: bgConsumerClasses.hover, alwaysOutput: true }, 'bg'),
      focusVisible: focusVisibleAppearance,
    },
    typography: {
      fontWeight: new FontWeightClassMapper(),
      fontFamily: new FontFamilyClassMapper(),
    },
  },
  accordionSummaryDefaults,
  ACCORDION_SUMMARY_CATEGORIES,
  undefined,
  'layout'
);
