import type { ReactElement } from "react";

/**
 * The chevron at the end of an AccordionItem summary. Like the theme module it imports nothing
 * from React at runtime (JSX needs only the JSX runtime), so `defaultTheme.accordion` stays
 * readable from a Server Component.
 */
export const accordionChevronIcon = (): ReactElement =>
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
  </svg>;
