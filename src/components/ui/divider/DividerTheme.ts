import type { BaseComponentTheme, DefaultSizedLayoutClassMappers } from "../theme/common";
import type { PyClassMapper, PxClassMapper } from "../theme/size";
import type { SimpleConsumerClassMapper } from "../theme/appearance";
import type { OrientationClassMapper, FlexClassMapper, ShrinkClassMapper, AlignSelfClassMapper } from "../theme/layout";

export interface DividerTheme extends BaseComponentTheme {
  size: {
    py: PyClassMapper;
    px: PxClassMapper;
  };
  appearance: {
    background: SimpleConsumerClassMapper;
  };
  layout: DefaultSizedLayoutClassMappers & {
    orientation: OrientationClassMapper;
    flex: FlexClassMapper;
    shrink: ShrinkClassMapper;
    alignSelf: AlignSelfClassMapper;
  };
}
