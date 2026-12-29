/** Margin props. The value follows the component's size, like the gap. */

export interface MarginProps {
  /** Enable margin on all sides */
  margin?: boolean;
  /** Enable only horizontal (inline) margin */
  marginX?: boolean;
  /** Enable only vertical (block) margin */
  marginY?: boolean;
  /** Enable only top margin */
  marginT?: boolean;
  /** Enable only bottom margin */
  marginB?: boolean;
  /** Disable margin (reset to 0) */
  noMargin?: boolean;
}
