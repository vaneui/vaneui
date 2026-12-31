import type { ReactElement } from "react";
import type { BaseComponentTheme, DefaultSizedLayoutClassMappers, DefaultLayoutClassMappers } from "../theme/common";
import type { SimpleConsumerClassMapper, ShadowAppearanceClassMapper, DisabledVisualClassMapper } from "../theme/appearance";
import type { StrongBorderClassMapper } from "../theme/appearance";
import type { BorderClassMapper, DirectionClassMapper, RadiusClassMapper, RingClassMapper, MultipleClassMapper, MaxWClassMapper, CursorClassMapper, FocusVisibleClassMapper, TransitionClassMapper, ShrinkClassMapper } from "../theme/layout";
import type { GapClassMapper, MarginClassMapper, PxClassMapper, PyClassMapper, FontSizeClassMapper } from "../theme/size";
import type { FontFamilyClassMapper, FontWeightClassMapper } from "../theme/typography";

/** Theme interface for the Accordion group */
export interface AccordionTheme extends BaseComponentTheme {
  size: {
    margin: MarginClassMapper;
  };
  layout: DefaultSizedLayoutClassMappers & {
    maxW: MaxWClassMapper;
    border: BorderClassMapper;
    ring: RingClassMapper;
    radius: RadiusClassMapper;
    flexDirection: DirectionClassMapper;
    multiple: MultipleClassMapper;
  };
  appearance: {
    background: SimpleConsumerClassMapper;
    text: SimpleConsumerClassMapper;
    border: SimpleConsumerClassMapper;
    strongBorder: StrongBorderClassMapper;
    ring: SimpleConsumerClassMapper;
    shadow: ShadowAppearanceClassMapper;
  };
}

/** Theme interface for an AccordionItem (`<details>`) */
export interface AccordionItemTheme extends BaseComponentTheme {
  size: {
    text: FontSizeClassMapper;
  };
  layout: DefaultLayoutClassMappers;
  appearance: {
    disabled: DisabledVisualClassMapper;
  };
}

/** Theme interface for the summary row */
export interface AccordionSummaryTheme extends BaseComponentTheme {
  size: {
    px: PxClassMapper;
    py: PyClassMapper;
    gap: GapClassMapper;
    text: FontSizeClassMapper;
  };
  layout: DefaultLayoutClassMappers & {
    cursor: CursorClassMapper;
    transition: TransitionClassMapper;
    focusVisible: FocusVisibleClassMapper;
  };
  appearance: {
    background: SimpleConsumerClassMapper;
    focusVisible: SimpleConsumerClassMapper;
  };
  typography: {
    fontWeight: FontWeightClassMapper;
    fontFamily: FontFamilyClassMapper;
  };
}

/** Theme interface for the content wrapper */
export interface AccordionContentTheme extends BaseComponentTheme {
  size: {
    px: PxClassMapper;
    py: PyClassMapper;
    gap: GapClassMapper;
  };
  layout: DefaultLayoutClassMappers & {
    flexDirection: DirectionClassMapper;
  };
}

/** Theme interface for the chevron */
export interface AccordionChevronTheme extends BaseComponentTheme {
  /** The default chevron; replace via `themeOverride` */
  chevronElement: () => ReactElement;
  layout: DefaultLayoutClassMappers & {
    shrink: ShrinkClassMapper;
  };
}
