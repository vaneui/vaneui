/**
 * Variant props for controlling component style variations
 */

export interface VariantProps {
  /** Filled variant - solid background with contrasting text color. A Label, List, MenuLabel, Caption or Spinner paints no fill and has the text color of an outline one (a List with `transparent={false}` paints its fill) */
  filled?: boolean;
  /** Outline variant - transparent background with border and colored text (default) */
  outline?: boolean;
  /** Ghost variant - transparent background, no border, appearance-colored text, tinted hover background */
  ghost?: boolean;
}
