import { ComponentTheme, interactiveClassMappers, bgActiveAppearance } from "../theme/common";
import type { TextareaProps } from "./TextareaProps";
import { StatusClassMapper, DisabledVisualClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import { ResizeClassMapper, AutosizeClassMapper, FieldFocusVisibleClassMapper, FieldTransitionClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import { TEXTAREA_CATEGORIES } from "./TextareaCategories";
import type { TextareaTheme } from "./TextareaTheme";
import { textareaDefaults } from "./textareaDefaults";

// An Input that wraps lines, with a resize handle. No error icon, so an invalid one needs an error text.
export const defaultTextareaTheme = new ComponentTheme<TextareaProps, TextareaTheme>(
  "textarea",
  "vane-textarea",
  {
    ...interactiveClassMappers,
    appearance: {
      ...interactiveClassMappers.appearance,
      background: bgActiveAppearance,
      status: new StatusClassMapper(),
      disabled: new DisabledVisualClassMapper(),
      readOnly: new ReadOnlyClassMapper(),
    },
    layout: {
      ...interactiveClassMappers.layout,
      alignSelf: new AlignSelfClassMapper(),
      maxW: new MaxWClassMapper(),
      resize: new ResizeClassMapper(),
      focusVisible: new FieldFocusVisibleClassMapper(),
      // the colors fade, the box-shadows that draw the focus line and halo do not
      transition: new FieldTransitionClassMapper(),
      autosize: new AutosizeClassMapper(),
    },
  },
  textareaDefaults,
  TEXTAREA_CATEGORIES,
  () => "textarea",
  'ui'
);
