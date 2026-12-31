import { ComponentTheme, interactiveClassMappers, bgActiveAppearance } from "../theme/common";
import type { SelectProps } from "./SelectProps";
import { StatusClassMapper, DisabledVisualClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import { AutosizeClassMapper, AutosizeWidthClassMapper, FieldFocusVisibleClassMapper, FieldTransitionClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import { INPUT_CATEGORIES } from "../input/InputCategories";
import type { InputTheme } from "../input/InputTheme";
import { selectDefaults } from "./selectDefaults";

// Shares InputTheme/INPUT_CATEGORIES; `appearance-none` drops the native arrow for the themed chevron.
export const defaultSelectTheme = new ComponentTheme<SelectProps, InputTheme>(
  "select",
  "vane-select appearance-none",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      status: new StatusClassMapper(),
      disabled: new DisabledVisualClassMapper(),
      readOnly: new ReadOnlyClassMapper(),
    },
    // `autosize` sizes the field to its selected option: field-sizing-content, and no base width class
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
  selectDefaults,
  INPUT_CATEGORIES,
  () => "select",
  'ui'
);
