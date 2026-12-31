import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { InputWrapperProps } from "./InputWrapperProps";
import { AutosizeWidthClassMapper, AutosizeClassMapper, FlexClassMapper, ShrinkClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import { DisabledOpacityClassMapper } from "../theme/appearance";
import { INPUT_WRAPPER_CATEGORIES } from "./InputWrapperCategories";
import type { InputWrapperTheme } from "./InputWrapperTheme";
import { inputWrapperDefaults } from "./inputWrapperDefaults";

// The box around an Input that holds a section or the error icon. While there is none it is `contents`.
export const defaultInputWrapperTheme = new ComponentTheme<InputWrapperProps, InputWrapperTheme>(
  "span",
  "vane-input-wrapper",
  {
    layout: {
      ...defaultLayoutClassMappers,
      // with an autosize Input the wrapper fits the field instead of filling the line
      width: new AutosizeWidthClassMapper(),
      maxW: new MaxWClassMapper(),
      autosize: new AutosizeClassMapper(),
      flex: new FlexClassMapper(),
      shrink: new ShrinkClassMapper(),
      alignSelf: new AlignSelfClassMapper(),
    },
    // with a section, the wrapper dims for a disabled field, so the section dims with it
    appearance: {
      disabled: new DisabledOpacityClassMapper(),
    },
  },
  inputWrapperDefaults,
  INPUT_WRAPPER_CATEGORIES,
  undefined,
  'ui'
);
