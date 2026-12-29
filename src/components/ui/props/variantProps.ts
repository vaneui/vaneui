/** Variant props for controlling component style variations */

export interface VariantProps {
  /** Solid background with contrasting text. A Label, List, MenuLabel, Caption or Spinner paints none. */
  filled?: boolean;
  /** Outline variant - transparent background with border and colored text (default) */
  outline?: boolean;
  /** Ghost variant - transparent background, no border, appearance-colored text, tinted hover background */
  ghost?: boolean;
}
