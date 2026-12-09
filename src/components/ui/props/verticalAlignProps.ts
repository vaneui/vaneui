/**
 * Vertical alignment of table cell content. Set it once on a Table, a section
 * (Thead, Tbody, Tfoot) or a row and every cell inside follows; a cell's own
 * prop wins.
 */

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
