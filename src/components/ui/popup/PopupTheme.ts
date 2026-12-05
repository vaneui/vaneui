import type { BaseTypographyComponentTheme, DefaultSizedLayoutClassMappers, DefaultTypographyClassMappers } from "../theme/common";
import type { RadiusClassMapper, DirectionClassMapper, BorderClassMapper, RingClassMapper, TransitionClassMapper, PointerEventsClassMapper, MinWidthClassMapper, MaxHeightClassMapper, AlignSelfClassMapper, JustifySelfClassMapper, ScrollFadeClassMapper } from "../theme/layout";
import type { GapClassMapper, PxClassMapper, PyClassMapper } from "../theme/size";
import type { ShadowAppearanceClassMapper, SimpleConsumerClassMapper } from "../theme/appearance";

export interface PopupTheme extends BaseTypographyComponentTheme {
  size: {
    px: PxClassMapper;
    py: PyClassMapper;
    gap: GapClassMapper;
  };
  layout: DefaultSizedLayoutClassMappers & {
    radius: RadiusClassMapper;
    flexDirection: DirectionClassMapper;
    border: BorderClassMapper;
    ring: RingClassMapper;
    transition: TransitionClassMapper;
    shadow: ShadowAppearanceClassMapper;
    pointerEvents: PointerEventsClassMapper;
    minWidth: MinWidthClassMapper;
    maxHeight: MaxHeightClassMapper;
    alignSelf: AlignSelfClassMapper;
    justifySelf: JustifySelfClassMapper;
    scrollFade: ScrollFadeClassMapper;
  };
  appearance: {
    background: SimpleConsumerClassMapper;
    text: SimpleConsumerClassMapper;
    border: SimpleConsumerClassMapper;
    ring: SimpleConsumerClassMapper;
  };
  typography: DefaultTypographyClassMappers;
}
