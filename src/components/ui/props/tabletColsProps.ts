/** Columns of a Grid2-6 below 1024px, in place of its own. A phone shows no more than these. */

export interface TabletColsProps {
  /** One column below 1024px */
  tabletCols1?: boolean;
  /** Two columns below 1024px. A phone keeps the grid's own count when that is lower. */
  tabletCols2?: boolean;
  /** Three columns below 1024px. A phone keeps the grid's own count when that is lower. */
  tabletCols3?: boolean;
  /** Four columns below 1024px. A phone keeps the grid's own count when that is lower. */
  tabletCols4?: boolean;
}
