import type { AccordionProps } from "./AccordionProps";

/** Default props for the Accordion group: a bordered surface split into rows, one item open at a time */
export const accordionDefaults: Partial<AccordionProps> = {
  md: true,
  flex: true,
  column: true,
  primary: true,
  outline: true,
  squircle: true,
  border: true,
  overflowHidden: true,
};
