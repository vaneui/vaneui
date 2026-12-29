import { ComponentTheme } from "../theme/common";
import { defaultColTheme } from "../col/defaultColTheme";
import type { ColTheme } from "../col/ColTheme";
import type { RadioGroupProps } from "./RadioGroupProps";
import { RADIO_GROUP_CATEGORIES } from "./RadioCategories";
import { radioGroupDefaults } from "./radioGroupDefaults";

// Col's mappers, as a `ui` element, so its gap follows the controls and not the looser layout one.
export const defaultRadioGroupTheme = new ComponentTheme<RadioGroupProps, ColTheme>(
  "div",
  "",
  defaultColTheme.themes,
  radioGroupDefaults,
  RADIO_GROUP_CATEGORIES,
  undefined,
  'ui'
);
