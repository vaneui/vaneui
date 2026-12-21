import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgActiveAppearance, shadowAppearance } from "../theme/common";
import type { IconButtonProps } from "./IconButtonProps";
import type { IconButtonTheme } from "./IconButtonTheme";
import { BUTTON_CATEGORIES } from "../props/categoryBuilders";
import { iconButtonDefaults } from "./iconButtonDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";

// A disabled one keeps the pointer, so it shows the not-allowed cursor: a native disabled <button>
// takes no click, and a disabled link renders without its href.
export const defaultIconButtonTheme = new ComponentTheme<IconButtonProps, IconButtonTheme>(
  "button",
  "vane-icon-button aspect-square min-h-(--min-h) min-w-(--min-h) [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      shadow: shadowAppearance,
      disabled: new DisabledVisualClassMapper(),
    },
    typography: defaultTypographyClassMappers,
  },
  iconButtonDefaults,
  BUTTON_CATEGORIES,
  (props: IconButtonProps) => props.href ? "a" : "button",
  'ui'
);
