/** Joins ARIA id lists, each id once: a control can get the same wiring twice, and would be read twice. */
export function joinIds(...lists: (string | undefined)[]): string | undefined {
  const ids = new Set(lists.join(' ').split(/\s+/).filter(Boolean));
  return [...ids].join(' ') || undefined;
}
