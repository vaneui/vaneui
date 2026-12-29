/** Read-only state: a gray field with its text at full strength, and a default cursor. */

export interface ReadOnlyProps {
  /** Show the value without letting it change: a gray field whose text can still be selected and submitted */
  readOnly?: boolean;
}
