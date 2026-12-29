import type { ReactElement } from "react";

/** The chevron between items. No runtime React import, so a Server Component can read `defaultTheme.breadcrumb`. */
export const breadcrumbSeparatorIcon = (): ReactElement =>
  <svg className="vane-breadcrumb-chevron" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
  </svg>;
