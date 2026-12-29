/** Digit spacing (font-variant-numeric). Inherited, so on a Table or a Card it reaches the text inside. */

export interface FontVariantNumericProps {
  /** Give every digit the same width, so numbers in a column or a live counter line up and do not shift */
  tabularNums?: boolean;
  /** Use the font's own digit widths (undoes tabularNums set on an ancestor) */
  proportionalNums?: boolean;
}
