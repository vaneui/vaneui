import type { AccordionSummaryProps } from "./AccordionPartProps";

/** Default props for the summary row: a full-width button-like row with a keyboard focus ring */
export const accordionSummaryDefaults: Partial<AccordionSummaryProps> = {
  md: true,
  flex: true,
  itemsCenter: true,
  justifyBetween: true,
  gap: true,
  padding: true,
  fontMedium: true,
  cursorPointer: true,
  transition: true,
  focusVisible: true,
};
