import type { BreadcrumbItemProps } from "./BreadcrumbItemProps";

/** A focus ring for links. A long item wraps; `whitespaceNowrap` keeps it on one line. */
export const breadcrumbItemDefaults: Partial<BreadcrumbItemProps> = {
  focusVisible: true,
  transition: true,
};
