/** Take the border color from the typography around it. */
export interface InheritBorderProps {
  /** Inherit border color from parent via CSS variable cascade */
  inheritBorder?: boolean;
  /** Keep own border color; do not inherit from parent */
  noInheritBorder?: boolean;
}
