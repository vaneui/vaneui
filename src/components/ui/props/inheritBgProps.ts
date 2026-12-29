/** Take the background color from the typography around it. */
export interface InheritBgProps {
  /** Inherit background color from parent via CSS variable cascade */
  inheritBg?: boolean;
  /** Keep own background; do not inherit from parent */
  noInheritBg?: boolean;
}
