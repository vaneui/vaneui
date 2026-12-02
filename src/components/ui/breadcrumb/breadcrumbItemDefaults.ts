import type { BreadcrumbItemProps } from "./BreadcrumbItemProps";

/** Default props for a trail item: a keyboard focus ring on links. A long item wraps onto more
 *  lines (`whitespaceNowrap` keeps it on one) */
export const breadcrumbItemDefaults: Partial<BreadcrumbItemProps> = {
  focusVisible: true,
  transition: true,
};
