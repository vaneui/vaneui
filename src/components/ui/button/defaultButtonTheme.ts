import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgActiveAppearance } from "../theme/common";
import type { ButtonProps } from "./ButtonProps";
import type { ButtonTheme } from "./ButtonTheme";
import { BUTTON_CATEGORIES } from "../props/categoryBuilders";
import { buttonDefaults } from "./buttonDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";

// A disabled one keeps the pointer, so it shows the not-allowed cursor: a native disabled <button>
// takes no click, and a disabled link renders without its href.
export const defaultButtonTheme = new ComponentTheme<ButtonProps, ButtonTheme>(
  "button",
  "vane-button min-h-(--min-h) [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      disabled: new DisabledVisualClassMapper(),
    },
    typography: defaultTypographyClassMappers,
  },
  buttonDefaults,
  BUTTON_CATEGORIES,
  (props: ButtonProps) => props.href ? "a" : "button",
  'ui'
);
