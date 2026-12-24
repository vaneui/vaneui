/**
 * Breakpoint props for responsive layout changes
 */

export interface BreakpointProps {
  /** Stack into a column at mobile width and below (max-mobile: 48rem) */
  mobileStack?: boolean;
  /** Stack into a column at tablet width and below (max-tablet: 64rem) */
  tabletStack?: boolean;
  /** Stack into a column at laptop width and below, below 1280px (max-desktop: 80rem) */
  laptopStack?: boolean;
  /** @deprecated Use `laptopStack`. The same prop under its old name. */
  desktopStack?: boolean;
}
