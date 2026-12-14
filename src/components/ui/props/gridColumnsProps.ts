/**
 * Grid columns props: how the column count changes with the width (Grid2-6)
 */

export interface GridColumnsProps {
  /** Keep the column count at every width: no drop to fewer columns below 1024px and 768px */
  noCollapse?: boolean;
  /** Fit the columns to the grid's own width: as many as are at least --grid-min wide (12rem), at most the grid's count */
  autoFit?: boolean;
}
