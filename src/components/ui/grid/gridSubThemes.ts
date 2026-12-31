import { defaultSizedLayoutClassMappers, layoutClassMappers, bgAppearance, textAppearance, borderAppearance } from "../theme/common";
import type { GridTheme } from "./GridTheme";
import { WrapClassMapper, DirectionClassMapper, RadiusClassMapper, BorderClassMapper, FlexClassMapper, ShrinkClassMapper, PointerEventsClassMapper, WhitespaceClassMapper, DividedClassMapper, MinWClassMapper, MaxWClassMapper, MinHClassMapper, GridColumnsClassMapper } from "../theme/layout";
import { FontVariantNumericClassMapper } from "../theme/typography";
import { StrongBorderClassMapper } from "../theme/appearance";
import type { DeepPartial } from "../../utils/deepPartial";

/** The sub-themes of Grid2-6, for a grid of `columns` whose base classes show `phoneColumns` on a phone. */
export const gridSubThemes = (columns: number, phoneColumns: number): DeepPartial<GridTheme> => ({
  size: layoutClassMappers.size,
  appearance: {
    background: bgAppearance,
    text: textAppearance,
    border: borderAppearance,
    strongBorder: new StrongBorderClassMapper(),
  },
  layout: {
    ...defaultSizedLayoutClassMappers,
    wrap: new WrapClassMapper(),
    flexDirection: new DirectionClassMapper(),
    radius: new RadiusClassMapper(),
    border: new BorderClassMapper(),
    flex: new FlexClassMapper(),
    shrink: new ShrinkClassMapper(),
    pointerEvents: new PointerEventsClassMapper(),
    whitespace: new WhitespaceClassMapper(),
    divided: new DividedClassMapper(),
    minW: new MinWClassMapper(),
    maxW: new MaxWClassMapper(),
    minH: new MinHClassMapper(),
    gridColumns: new GridColumnsClassMapper(columns, phoneColumns),
    fontVariantNumeric: new FontVariantNumericClassMapper(),
  },
});
