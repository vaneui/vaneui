import type { ShowProps } from './showProps';
import type { SkeletonProps } from './skeletonProps';

/** Hide props. They carry `show` and `skeleton` too, as every list with `hide` takes both. */

export interface HideProps extends ShowProps, SkeletonProps {
  /** Hide element on mobile devices and below (max-mobile: 48rem) */
  mobileHide?: boolean;
  /** Hide element on tablet devices and below (max-tablet: 64rem) */
  tabletHide?: boolean;
  /** Hide element on laptop devices and below, below 1280px (max-desktop: 80rem) */
  laptopHide?: boolean;
  /** @deprecated Use `laptopHide`. The same prop under its old name. */
  desktopHide?: boolean;
}
