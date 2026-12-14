/**
 * Line breaking of text (text-wrap).
 */

export interface TextWrapProps {
  /** Even out the line lengths of a heading or a short paragraph (text-wrap: balance) */
  textBalance?: boolean;
  /** Avoid a lone word on the last line of a paragraph (text-wrap: pretty) */
  textPretty?: boolean;
}
