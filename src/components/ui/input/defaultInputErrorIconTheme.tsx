import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { InputErrorIconProps } from "./InputErrorIconProps";
import { SimpleConsumerClassMapper } from "../theme/appearance";
import { FontSizeClassMapper } from "../theme/size";
import { PointerEventsClassMapper } from "../theme/layout";
import { INPUT_ERROR_ICON_CATEGORIES } from "./InputErrorIconCategories";
import type { InputErrorIconTheme } from "./InputErrorIconTheme";
import { inputErrorIconDefaults } from "./inputErrorIconDefaults";

// Decorative trailing alert icon for an error-state <Input>. Rendered as a real
// themed element (not a CSS background-image), so it goes through the theme
// system like every other VaneUI part: the SVG is swappable via `themeOverride`
// (errorIconElement), its color via the `color` mapper / `extraClasses`. The svg
// is the icon of a Button of the field's size (--icon-size, 14 / 16 / 16 / 16 / 20px,
// set per data-size in rules.css with the field's other icons), centred in the
// inset-y-0 span, and offsets by --gap. fill="currentColor" follows the color mapper.
export const defaultInputErrorIconTheme = new ComponentTheme<InputErrorIconProps, InputErrorIconTheme>(
  "span",
  "vane-input-error-icon inset-y-0 end-(--gap) [&>svg]:size-(--icon-size)",
  {
    // stem and dot must wind OPPOSITE the disc or nonzero fill merges them into it instead of cutting through
    errorIconElement: () =>
      <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 3a1 1 0 011 1v4.5a1 1 0 11-2 0V6a1 1 0 011-1zm0 7.75a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5z" />
      </svg>,
    size: {
      text: new FontSizeClassMapper(),
    },
    appearance: {
      color: new SimpleConsumerClassMapper({ base: "text-(--vane-danger-ink)", alwaysOutput: true }, 'text'),
    },
    layout: {
      ...defaultLayoutClassMappers,
      pointerEvents: new PointerEventsClassMapper(),
    },
  },
  inputErrorIconDefaults,
  INPUT_ERROR_ICON_CATEGORIES,
  undefined,
  'ui'
);
