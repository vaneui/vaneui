/**
 * Digit spacing (font-variant-numeric). Inherited: set it on a Table, a Card
 * or a layout box and the text inside follows.
 */

export interface FontVariantNumericProps {
  /** Give every digit the same width, so numbers in a column or a live counter line up and do not shift */
  tabularNums?: boolean;
  /** Use the font's own digit widths (undoes tabularNums set on an ancestor) */
  proportionalNums?: boolean;
}
