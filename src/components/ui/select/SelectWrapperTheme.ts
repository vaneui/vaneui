import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { WidthClassMapper, AutosizeClassMapper, FlexClassMapper, ShrinkClassMapper, AlignSelfClassMapper, MaxWClassMapper } from "../theme/layout";
import type { DisabledOpacityClassMapper } from "../theme/appearance";

/** Theme interface for the select wrapper element */
export interface SelectWrapperTheme extends BaseComponentTheme {
  layout: DefaultLayoutClassMappers & {
    width: WidthClassMapper;
    maxW: MaxWClassMapper;
    autosize: AutosizeClassMapper;
    flex: FlexClassMapper;
    shrink: ShrinkClassMapper;
    alignSelf: AlignSelfClassMapper;
  };
  appearance: {
    disabled: DisabledOpacityClassMapper;
  };
}
