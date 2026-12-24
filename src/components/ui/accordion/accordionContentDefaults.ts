import type { AccordionContentProps } from "./AccordionPartProps";

/** Default props for the content wrapper: it carries the item's inset, with room below and none above */
export const accordionContentDefaults: Partial<AccordionContentProps> = {
  md: true,
  flex: true,
  column: true,
  gap: true,
  padding: true,
  // the inline inset steps down with the viewport like a Card's (rules.css)
  responsiveSizing: true,
};
