/**
 * List style props for choosing the marker type on <List>.
 * All six are mutually exclusive. When more than one is set to true,
 * tuple order in ComponentKeys.listStyle determines which wins
 * (listDisc → listDecimal → listCircle → listSquare → listLowerAlpha → listLowerRoman).
 */
export interface ListStyleProps {
  /** Filled bullet, the default for unordered lists (emits list-disc) */
  listDisc?: boolean;
  /** Arabic numerals, the default for ordered lists (emits list-decimal) */
  listDecimal?: boolean;
  /** Hollow circle, the usual marker of a second-level unordered list (emits list-[circle]) */
  listCircle?: boolean;
  /** Filled square, the usual marker of a third-level unordered list (emits list-[square]) */
  listSquare?: boolean;
  /** Lowercase letters a, b, c, the usual marker of a second-level ordered list (emits list-[lower-alpha]) */
  listLowerAlpha?: boolean;
  /** Lowercase roman numerals i, ii, iii, the usual marker of a third-level ordered list (emits list-[lower-roman]) */
  listLowerRoman?: boolean;
}
