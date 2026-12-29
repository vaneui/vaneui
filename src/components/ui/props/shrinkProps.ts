/** Lets a flex item shrink or not, on its own, so it can be combined with `flex1` or `flexAuto`. */

export interface ShrinkProps {
  /** Prevent the flex item from shrinking below its content size (= `shrink-0`) */
  noShrink?: boolean;
}
