import React from 'react';
import type { TypographyProps } from "../common";
import type { CleanHTMLProps, FocusVisibleProps, MaxWProps } from "../../props";

/** Typography and anchor props, plus `focusVisible` (on by default). No maximum width, as a Link is inline. */
export type LinkProps = Omit<TypographyProps, keyof MaxWProps> &
  FocusVisibleProps &
  CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>> & {
  /** URL to navigate to */
  href?: string;
  /** Mark as external link. Auto-sets target="_blank" and rel="noopener noreferrer". */
  external?: boolean;
  /** Disable the link: it stays focusable, but has no href and ignores click and Enter. */
  disabled?: boolean;
};
