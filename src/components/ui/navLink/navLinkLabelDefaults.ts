import type { NavLinkLabelProps } from "./NavLinkLabelProps";

/** Default props for NavLink label sub-theme */
export const navLinkLabelDefaults: Partial<NavLinkLabelProps> = {
  truncate: true,
  // clip, not hidden: a hidden box can still be scrolled by a text search or a selection
  overflowClip: true,
  // the label takes the free space, so a trailing Badge or icon sits at the row's end
  flex1: true,
  // so that a label longer than the row is cut instead of widening it
  minW0: true,
};
