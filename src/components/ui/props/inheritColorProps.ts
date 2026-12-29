/** Take the text color from the typography around it. */
export interface InheritColorProps {
  /** Inherit text color from parent via CSS variable cascade (suppresses data-appearance emission) */
  inheritColor?: boolean;
  /** Keep own text color; do not inherit from parent */
  noInheritColor?: boolean;
}
