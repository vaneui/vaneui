/** Where a list's markers sit: `listInside` in the line of the text, `listOutside` before it. */
export interface ListPositionProps {
  /** Place list markers inside the content area (emits list-inside) */
  listInside?: boolean;
  /** Hang list markers outside the content area (emits list-outside) */
  listOutside?: boolean;
}
