/** Vertical alignment of table cells. Set on a Table, section or row it reaches every cell; a cell's own wins. */

export interface VerticalAlignProps {
  /** Align cell content to the top of the row (the default) */
  alignTop?: boolean;
  /** Center cell content vertically in the row */
  alignMiddle?: boolean;
  /** Align cell content to the bottom of the row */
  alignBottom?: boolean;
  /** Align the first text line of the cells in a row on one baseline */
  alignBaseline?: boolean;
}
