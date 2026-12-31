import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { SimpleConsumerClassMapper, DisabledOpacityClassMapper, ReadOnlyClassMapper } from "../theme/appearance";
import type { FocusVisibleClassMapper, AlignSelfClassMapper, SrOnlyClassMapper, WidthClassMapper } from "../theme/layout";
import type { SizeClassMapper } from "../theme/size";

/** Theme interface for checkbox wrapper element */
export interface CheckboxWrapperTheme extends BaseComponentTheme {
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
    variant: SimpleConsumerClassMapper;
    focusVisible: SimpleConsumerClassMapper;
    disabled: DisabledOpacityClassMapper;
    readOnly: ReadOnlyClassMapper;
  };
}
