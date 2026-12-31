/** Variant props for controlling component style variations */

export interface VariantProps {
  /** Solid background with contrasting text. A Label, List, MenuLabel, Caption or Spinner paints none. */
  filled?: boolean;
  /** A light surface with a line around it and text in the appearance color */
  outline?: boolean;
  /** Ghost variant - transparent background, no border, appearance-colored text, tinted hover background */
  ghost?: boolean;
}
