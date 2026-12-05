import { createContext, useContext } from 'react';

/** What an item takes from its Accordion */
export interface AccordionContextValue {
  /** Name shared by the items' `<details>`, so the browser keeps one open; undefined with `multiple` */
  name?: string;
  /** The size the items follow (set on the Accordion, or changed by its theme defaults); an item's own size prop wins */
  sizeKey?: string;
}

export const AccordionContext = createContext<AccordionContextValue | null>(null);

export function useAccordionContext(): AccordionContextValue | null {
  return useContext(AccordionContext);
}
