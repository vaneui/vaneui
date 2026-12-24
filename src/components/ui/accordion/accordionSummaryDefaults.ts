import type { AccordionSummaryProps } from "./AccordionPartProps";

/** Default props for the summary row: a full-width button-like row with a keyboard focus ring */
export const accordionSummaryDefaults: Partial<AccordionSummaryProps> = {
  md: true,
  flex: true,
  itemsCenter: true,
  justifyBetween: true,
  gap: true,
  padding: true,
  // the inline inset steps down with the viewport like a Card's (rules.css)
  responsiveSizing: true,
  fontMedium: true,
  // the UI font like Button and NavLink, not the page's body font
  fontSans: true,
  cursorPointer: true,
  transition: true,
  focusVisible: true,
};
