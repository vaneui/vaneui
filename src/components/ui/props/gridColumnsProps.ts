/** Grid columns props: how the column count changes with the width (Grid2-6) */

export interface GridColumnsProps {
  /** Keep the column count at every width: no drop to fewer columns below 1024px and 768px */
  noCollapse?: boolean;
  /** As many columns as fit, each at least --grid-min wide (12rem), up to the grid's count */
  autoFit?: boolean;
}
