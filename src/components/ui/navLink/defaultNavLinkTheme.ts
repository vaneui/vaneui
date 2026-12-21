import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgHoverActiveOnlyAppearance } from "../theme/common";
import type { NavLinkProps } from "./NavLinkProps";
import type { NavLinkTheme } from "./NavLinkTheme";
import { NAV_LINK_CATEGORIES } from "./NavLinkCategories";
import { IndicatorClassMapper } from "../theme/layout";
import { navLinkDefaults } from "./navLinkDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";

// A disabled one keeps the pointer, so it shows the not-allowed cursor: a native disabled <button>
// takes no click, and a disabled link renders without its href.
export const defaultNavLinkTheme = new ComponentTheme<NavLinkProps, NavLinkTheme>(
  "a",
  "vane-nav-link [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgHoverActiveOnlyAppearance,
      disabled: new DisabledVisualClassMapper(),
    },
    layout: {
      ...interactiveClassMappers.layout,
      indicator: new IndicatorClassMapper(),
    },
    typography: defaultTypographyClassMappers,
  },
  navLinkDefaults,
  NAV_LINK_CATEGORIES,
  (props: NavLinkProps) => props.href ? "a" : "button",
  'ui'
);
