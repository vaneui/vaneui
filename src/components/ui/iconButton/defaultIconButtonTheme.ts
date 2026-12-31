import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgActiveAppearance, shadowAppearance } from "../theme/common";
import type { IconButtonProps } from "./IconButtonProps";
import type { IconButtonTheme } from "./IconButtonTheme";
import { ICON_BUTTON_CATEGORIES } from "../props/categoryBuilders";
import { iconButtonDefaults } from "./iconButtonDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";
import { AspectClassMapper } from "../theme/layout";

// A disabled one keeps the pointer for its cursor: a native <button> takes no click, and a link has no href.
export const defaultIconButtonTheme = new ComponentTheme<IconButtonProps, IconButtonTheme>(
  "button",
  "vane-icon-button min-h-(--min-h) min-w-(--min-h) [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      shadow: shadowAppearance,
      disabled: new DisabledVisualClassMapper(),
    },
    layout: { ...interactiveClassMappers.layout, aspect: new AspectClassMapper() },
    typography: defaultTypographyClassMappers,
  },
  iconButtonDefaults,
  ICON_BUTTON_CATEGORIES,
  (props: IconButtonProps) => props.href ? "a" : "button",
  'ui'
);
