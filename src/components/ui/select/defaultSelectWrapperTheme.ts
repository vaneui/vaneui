import { ComponentTheme, defaultLayoutClassMappers } from "../theme/common";
import type { SelectWrapperProps } from "./SelectWrapperProps";
import { AutosizeWidthClassMapper, AutosizeClassMapper, FlexClassMapper, ShrinkClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import { DisabledOpacityClassMapper } from "../theme/appearance";
import { SELECT_WRAPPER_CATEGORIES } from "./SelectWrapperCategories";
import type { SelectWrapperTheme } from "./SelectWrapperTheme";
import { selectWrapperDefaults } from "./selectWrapperDefaults";

// Positioning shell so the chevron can overlay the field's trailing edge; mirrors inputWrapper.
export const defaultSelectWrapperTheme = new ComponentTheme<SelectWrapperProps, SelectWrapperTheme>(
  "span",
  "vane-select-wrapper",
  {
    layout: {
      ...defaultLayoutClassMappers,
      // with an autosize Select the wrapper fits the field instead of filling the line
      width: new AutosizeWidthClassMapper(),
      maxW: new MaxWClassMapper(),
      autosize: new AutosizeClassMapper(),
      flex: new FlexClassMapper(),
      shrink: new ShrinkClassMapper(),
      alignSelf: new AlignSelfClassMapper(),
    },
    // the chevron is a sibling, so dimming only the field would leave it at full strength
    appearance: {
      disabled: new DisabledOpacityClassMapper(),
    },
  },
  selectWrapperDefaults,
  SELECT_WRAPPER_CATEGORIES,
  undefined,
  'ui'
);
