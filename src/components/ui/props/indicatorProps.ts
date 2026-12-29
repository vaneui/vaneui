/** A line that marks the active item, with no layout shift: a bar inside it, or on a sharp item its edge. */

export interface IndicatorProps {
  /** Marks the active item at its start: on a sharp item a 1px rail turns into a 2px mark, on any other a 3px bar. */
  indicatorStart?: boolean;
  /** Marks the active item at its bottom: a 2px bar, on the edge of a sharp item, under the label of any other. */
  indicatorBottom?: boolean;
}
