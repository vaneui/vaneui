import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { WidthClassMapper, AutosizeClassMapper, ShrinkClassMapper } from "../theme/layout";
import type { DisabledOpacityClassMapper } from "../theme/appearance";

/** Theme interface for the input wrapper element */
export interface InputWrapperTheme extends BaseComponentTheme {
  layout: DefaultLayoutClassMappers & {
    width: WidthClassMapper;
    autosize: AutosizeClassMapper;
    shrink: ShrinkClassMapper;
  };
  appearance: {
    disabled: DisabledOpacityClassMapper;
  };
}
