import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { SimpleConsumerClassMapper, DisabledOpacityClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import type { FocusVisibleClassMapper, AlignSelfClassMapper, SrOnlyClassMapper, WidthClassMapper } from "../theme/layout";
import type { SizeClassMapper } from "../theme/size";

/** Theme interface for the switch wrapper element */
export interface SwitchWrapperTheme extends BaseComponentTheme {
  size: {
    height: SizeClassMapper;
  };
  layout: DefaultLayoutClassMappers & {
    focusVisible: FocusVisibleClassMapper;
    alignSelf: AlignSelfClassMapper;
    width: WidthClassMapper;
    srOnly: SrOnlyClassMapper;
  };
  appearance: {
    focusVisible: SimpleConsumerClassMapper;
    disabled: DisabledOpacityClassMapper;
    readOnly: ReadOnlyClassMapper;
  };
}
