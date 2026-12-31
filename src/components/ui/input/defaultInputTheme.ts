import { ComponentTheme, interactiveClassMappers, bgActiveAppearance } from "../theme/common";
import type { InputProps } from "./InputProps";
import { StatusClassMapper, DisabledVisualClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import { AutosizeClassMapper, AutosizeWidthClassMapper, FieldFocusVisibleClassMapper, FieldTransitionClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import { INPUT_CATEGORIES } from "./InputCategories";
import type { InputTheme } from "./InputTheme";
import { inputDefaults } from "./inputDefaults";

export const defaultInputTheme = new ComponentTheme<InputProps, InputTheme>(
  "input",
  "vane-input",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      status: new StatusClassMapper(),
      disabled: new DisabledVisualClassMapper(),
      readOnly: new ReadOnlyClassMapper(),
    },
    // `autosize` sizes the field to its text: field-sizing-content, and no base width class
    layout: {
      ...interactiveClassMappers.layout,
      alignSelf: new AlignSelfClassMapper(),
      width: new AutosizeWidthClassMapper(),
      maxW: new MaxWClassMapper(),
      focusVisible: new FieldFocusVisibleClassMapper(),
      // the colors fade, the box-shadows that draw the focus line and halo do not
      transition: new FieldTransitionClassMapper(),
      autosize: new AutosizeClassMapper(),
    },
  },
  inputDefaults,
  INPUT_CATEGORIES,
  () => "input",
  'ui'
);
