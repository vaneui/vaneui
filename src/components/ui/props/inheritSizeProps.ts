/** Take the font size and line height from the typography around it. */
export interface InheritSizeProps {
  /** Inherit font-size and line-height from the nearest parent typography element */
  inheritSize?: boolean;
  /** Keep own font-size; do not inherit from parent */
  noInheritSize?: boolean;
}
