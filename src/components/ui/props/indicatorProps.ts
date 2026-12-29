/**
 * Indicator props: a line that marks the active item, with no layout shift: a bar inside the item, or
 * on a sharp item an inset shadow on its edge
 */

export interface IndicatorProps {
  /** Marks the active or selected item at its start: on a squircle, rounded or pill item a 3px bar inside the start edge, half the item's height; on a sharp item a 1px rail along the start edge that turns into a 2px accent mark */
  indicatorStart?: boolean;
  /** Marks the active or selected item at its bottom, for tab bars: on a squircle, rounded or pill item a 2px bar under the label; on a sharp item a 2px accent bar on the bottom edge */
  indicatorBottom?: boolean;
}
