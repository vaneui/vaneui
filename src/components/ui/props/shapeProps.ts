/**
 * Shape props for controlling component border radius
 */

export interface ShapeProps {
  /** Medium rounded corners (default) */
  rounded?: boolean;
  /** Fully rounded corners (circular) */
  pill?: boolean;
  /** No rounded corners (square) */
  sharp?: boolean;
  /** Smooth, continuous corners (`corner-shape: squircle`) with a larger radius, so they read as
   * round as `rounded`; exactly `rounded` in browsers without `corner-shape` */
  squircle?: boolean;
}
