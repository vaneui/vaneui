/** Word break props for controlling how text breaks to prevent overflow */

export interface WordBreakProps {
  /** Reset breaking - overflow-wrap and word-break normal */
  breakNormal?: boolean;
  /** Break long words to prevent overflow - overflow-wrap: break-word */
  breakWords?: boolean;
  /** Break between any two characters - word-break: break-all */
  breakAll?: boolean;
  /** Do not break CJK text - word-break: keep-all */
  breakKeep?: boolean;
}

/** The same names on an Input, Textarea or Select, for an app that wrote them. */
export interface DeprecatedWordBreakProps {
  /** @deprecated Does nothing on a text field, whose text it does not reach. */
  breakNormal?: boolean;
  /** @deprecated Does nothing on a text field, whose text it does not reach. */
  breakWords?: boolean;
  /** @deprecated Does nothing on a text field, whose text it does not reach. */
  breakAll?: boolean;
  /** @deprecated Does nothing on a text field, whose text it does not reach. */
  breakKeep?: boolean;
}
