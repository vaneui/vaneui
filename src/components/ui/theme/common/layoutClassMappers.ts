import { defaultSizedLayoutClassMappers } from "./ComponentTheme";
import { PxClassMapper } from "../size/pxClassMapper";
import { PyClassMapper } from "../size/pyClassMapper";
import { GapClassMapper } from "../size/gapClassMapper";
import { MarginClassMapper } from "../size/marginClassMapper";
import { WrapClassMapper } from "../layout/wrapClassMapper";
import { DirectionClassMapper } from "../layout/directionClassMapper";
import { BorderClassMapper } from "../layout/borderClassMapper";
import { RingClassMapper } from "../layout/ringClassMapper";
import { RadiusClassMapper } from "../layout/radiusClassMapper";
import { FlexClassMapper } from "../layout/flexClassMapper";
import { ShrinkClassMapper } from "../layout/shrinkClassMapper";
import { PointerEventsClassMapper } from "../layout/pointerEventsClassMapper";
import { WhitespaceClassMapper } from "../layout/whitespaceClassMapper";
import { AspectClassMapper } from "../layout/aspectClassMapper";
import { ScrollFadeClassMapper, ScrollShadowClassMapper } from "../layout/scrollClassMappers";
import { MinWClassMapper } from "../layout/minWClassMapper";
import { MaxWClassMapper } from "../layout/maxWClassMapper";
import { MinHClassMapper } from "../layout/minHClassMapper";
import { CursorClassMapper } from "../layout/cursorClassMapper";
import { FontVariantNumericClassMapper } from "../typography/fontVariantNumericClassMapper";
import { StrongBorderClassMapper } from "../appearance/strongBorderClassMapper";
import { bgAppearance, textAppearance, borderAppearance, ringAppearance, shadowAppearance } from "./appearanceClassMappers";

// shared by Card, Section, Container, Stack, Row, Col; individual components may extend/override
export const layoutClassMappers = {
  size: {
    px: new PxClassMapper(),
    py: new PyClassMapper(),
    gap: new GapClassMapper(),
    margin: new MarginClassMapper(),
  },
  appearance: {
    background: bgAppearance,
    text: textAppearance,
    border: borderAppearance,
    strongBorder: new StrongBorderClassMapper(),
    ring: ringAppearance,
    shadow: shadowAppearance,
  },
  layout: {
    ...defaultSizedLayoutClassMappers,
    wrap: new WrapClassMapper(),
    flexDirection: new DirectionClassMapper(),
    border: new BorderClassMapper(),
    ring: new RingClassMapper(),
    radius: new RadiusClassMapper(),
    flex: new FlexClassMapper(),
    shrink: new ShrinkClassMapper(),
    pointerEvents: new PointerEventsClassMapper(),
    whitespace: new WhitespaceClassMapper(),
    aspect: new AspectClassMapper(),
    scrollShadow: new ScrollShadowClassMapper(),
    scrollFade: new ScrollFadeClassMapper(),
    minW: new MinWClassMapper(),
    maxW: new MaxWClassMapper(),
    minH: new MinHClassMapper(),
    cursor: new CursorClassMapper(),
    fontVariantNumeric: new FontVariantNumericClassMapper(),
  },
};
