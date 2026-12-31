import type { BaseTypographyComponentTheme, DefaultSizedLayoutClassMappers, BaseComponentTheme } from "./ComponentTheme";
import type { AspectClassMapper } from "../layout/aspectClassMapper";
import type { ScrollFadeClassMapper, ScrollShadowClassMapper } from "../layout/scrollClassMappers";
import type { FontSizeClassMapper } from "../size/fontSizeClassMapper";
import type { LineHeightClassMapper } from "../size/lineHeightClassMapper";
import type { GapClassMapper } from "../size/gapClassMapper";
import type { PxClassMapper } from "../size/pxClassMapper";
import type { PyClassMapper } from "../size/pyClassMapper";
import type { BreakpointClassMapper } from "../size/breakpointClassMapper";
import type { MarginClassMapper } from "../size/marginClassMapper";
import type { RadiusClassMapper } from "../layout/radiusClassMapper";
import type { BorderClassMapper } from "../layout/borderClassMapper";
import type { RingClassMapper } from "../layout/ringClassMapper";
import type { FocusVisibleClassMapper } from "../layout/focusVisibleClassMapper";
import type { WrapClassMapper } from "../layout/wrapClassMapper";
import type { DirectionClassMapper } from "../layout/directionClassMapper";
import type { CursorClassMapper } from "../layout/cursorClassMapper";
import type { TransitionClassMapper } from "../layout/transitionClassMapper";
import type { WhitespaceClassMapper } from "../layout/whitespaceClassMapper";
import type { WordBreakClassMapper } from "../layout/wordBreakClassMapper";
import type { FlexClassMapper } from "../layout/flexClassMapper";
import type { ShrinkClassMapper } from "../layout/shrinkClassMapper";
import type { SimpleConsumerClassMapper } from "../appearance/simpleConsumerClassMapper";
import type { ShadowAppearanceClassMapper } from "../appearance/shadowAppearanceClassMapper";
import type { DisabledVisualClassMapper } from "../appearance/disabledClassMapper";
import type { StrongBorderClassMapper } from "../appearance/strongBorderClassMapper";
import type { PointerEventsClassMapper } from "../layout/pointerEventsClassMapper";
import type { TextAlignClassMapper } from "../typography/textAlignClassMapper";
import type { FontVariantNumericClassMapper } from "../typography/fontVariantNumericClassMapper";
import type { MinWClassMapper } from "../layout/minWClassMapper";
import type { MaxWClassMapper } from "../layout/maxWClassMapper";
import type { MinHClassMapper } from "../layout/minHClassMapper";
import type { FlexDividedClassMapper } from "../layout/dividedClassMapper";

export interface InteractiveSizeClassMapper {
  px: PxClassMapper;
  py: PyClassMapper;
  text: FontSizeClassMapper;
  lineHeight: LineHeightClassMapper;
  gap: GapClassMapper;
}

export interface InteractiveAppearanceClassMappers {
  background: SimpleConsumerClassMapper;
  text: SimpleConsumerClassMapper;
  border: SimpleConsumerClassMapper;
  ring: SimpleConsumerClassMapper;
  focusVisible: SimpleConsumerClassMapper;
  shadow: ShadowAppearanceClassMapper;
  disabled: DisabledVisualClassMapper;
}

export interface InteractiveLayoutClassMappers extends DefaultSizedLayoutClassMappers {
  border: BorderClassMapper;
  ring: RingClassMapper;
  focusVisible: FocusVisibleClassMapper;
  radius: RadiusClassMapper;
  wrap: WrapClassMapper;
  flexDirection: DirectionClassMapper;
  cursor: CursorClassMapper;
  transition: TransitionClassMapper;
  whitespace: WhitespaceClassMapper;
  wordBreak: WordBreakClassMapper;
  flex: FlexClassMapper;
  shrink: ShrinkClassMapper;
}

export interface InteractiveComponentTheme extends BaseTypographyComponentTheme {
  size: InteractiveSizeClassMapper;
  appearance: InteractiveAppearanceClassMappers;
  layout: InteractiveLayoutClassMappers;
}

/** @deprecated Use InteractiveLayoutClassMappers — cursor now included in base. */
export type ButtonLayoutClassMappers = InteractiveLayoutClassMappers;

export interface LayoutSizeClassMapper {
  px: PxClassMapper;
  py: PyClassMapper;
  gap: GapClassMapper;
  margin: MarginClassMapper;
}

export interface LayoutAppearanceClassMappers {
  background: SimpleConsumerClassMapper;
  text: SimpleConsumerClassMapper;
  border: SimpleConsumerClassMapper;
  strongBorder: StrongBorderClassMapper;
  ring: SimpleConsumerClassMapper;
  shadow: ShadowAppearanceClassMapper;
}

export interface LayoutLayoutClassMappers extends DefaultSizedLayoutClassMappers {
  wrap: WrapClassMapper;
  flexDirection: DirectionClassMapper;
  border: BorderClassMapper;
  ring: RingClassMapper;
  radius: RadiusClassMapper;
  flex: FlexClassMapper;
  shrink: ShrinkClassMapper;
  pointerEvents: PointerEventsClassMapper;
  whitespace: WhitespaceClassMapper;
  aspect: AspectClassMapper;
  scrollShadow: ScrollShadowClassMapper;
  scrollFade: ScrollFadeClassMapper;
  minW: MinWClassMapper;
  maxW: MaxWClassMapper;
  minH: MinHClassMapper;
  cursor: CursorClassMapper;
  fontVariantNumeric: FontVariantNumericClassMapper;
}

export interface BasicFlexLayoutComponentTheme extends BaseComponentTheme {
  size: LayoutSizeClassMapper;
  appearance: LayoutAppearanceClassMappers;
  layout: LayoutLayoutClassMappers;
  typography: { textAlign: TextAlignClassMapper };
}

// Stack, Row and Col can change direction below a breakpoint and, with an href, show a focus ring.
export interface FlexLayoutComponentTheme extends BaseComponentTheme {
  size: LayoutSizeClassMapper & { breakpoint: BreakpointClassMapper };
  appearance: LayoutAppearanceClassMappers & { focusVisible: SimpleConsumerClassMapper };
  layout: LayoutLayoutClassMappers & { focusVisible: FocusVisibleClassMapper; divided: FlexDividedClassMapper };
  typography: { textAlign: TextAlignClassMapper };
}
