/** Shape props for controlling component border radius */

export interface ShapeProps {
  /** Round corners at the plain radius of the size */
  rounded?: boolean;
  /** Fully rounded corners (circular) */
  pill?: boolean;
  /** No rounded corners (square) */
  sharp?: boolean;
  /** Smooth corners (`corner-shape: squircle`), most components' default; exactly `rounded` where not supported */
  squircle?: boolean;
}
