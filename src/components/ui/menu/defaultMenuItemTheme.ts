import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgHoverActiveOnlyAppearance } from "../theme/common";
import type { MenuItemProps } from "./MenuItemProps";
import type { MenuItemTheme } from "./MenuItemTheme";
import { MENU_ITEM_CATEGORIES } from "./MenuItemCategories";
import { menuItemDefaults } from "./menuItemDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";

// A disabled one keeps the pointer, so it shows the not-allowed cursor: a native disabled <button>
// takes no click, and a disabled link renders without its href.
export const defaultMenuItemTheme = new ComponentTheme<MenuItemProps, MenuItemTheme>(
  "button",
  "vane-menu-item [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgHoverActiveOnlyAppearance,
      disabled: new DisabledVisualClassMapper(),
    },
    typography: defaultTypographyClassMappers,
  },
  menuItemDefaults,
  MENU_ITEM_CATEGORIES,
  (props: MenuItemProps) => props.href ? "a" : "button",
  'ui'
);
