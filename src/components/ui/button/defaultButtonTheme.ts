import { ComponentTheme, defaultTypographyClassMappers, interactiveClassMappers, bgActiveAppearance } from "../theme/common";
import type { ButtonProps } from "./ButtonProps";
import type { ButtonTheme } from "./ButtonTheme";
import { BUTTON_CATEGORIES, MAX_W } from "../props/categoryBuilders";
import { buttonDefaults } from "./buttonDefaults";
import { DisabledVisualClassMapper } from "../theme/appearance";
import { MaxWClassMapper } from "../theme/layout";

// A disabled one keeps the pointer for its cursor: a native <button> takes no click, and a link has no href.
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
    layout: { ...interactiveClassMappers.layout, maxW: new MaxWClassMapper() },
    typography: defaultTypographyClassMappers,
  },
  buttonDefaults,
  [...BUTTON_CATEGORIES, ...MAX_W],
  (props: ButtonProps) => props.href ? "a" : "button",
  'ui'
);
