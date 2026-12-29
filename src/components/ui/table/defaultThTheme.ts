import { ComponentTheme, defaultLayoutClassMappers, textAppearance, borderAppearance, filledSurfaceAppearance } from "../theme/common";
import type { ThProps } from "./ThProps";
import type { ThTheme } from "./ThTheme";
import { TH_CATEGORIES } from "./ThCategories";
import { thDefaults } from "./thDefaults";
import { PxClassMapper, TableCellPyClassMapper, FontSizeClassMapper } from "../theme/size";
import { BorderClassMapper, WidthClassMapper, HeightClassMapper, VerticalAlignClassMapper } from "../theme/layout";
import { TextAlignClassMapper, FontWeightClassMapper, FontVariantNumericClassMapper } from "../theme/typography";

export const defaultThTheme = new ComponentTheme<ThProps, ThTheme>(
  "th",
  "vane-table-cell vane-table-head-cell",
  {
    size: {
      px: new PxClassMapper(),
      py: new TableCellPyClassMapper(),
      fontSize: new FontSizeClassMapper(),
    },
    appearance: {
      surface: filledSurfaceAppearance,
      text: textAppearance,
      border: borderAppearance,
    },
    layout: {
      ...defaultLayoutClassMappers,
      border: new BorderClassMapper(),
      width: new WidthClassMapper(),
      height: new HeightClassMapper(),
      verticalAlign: new VerticalAlignClassMapper(),
    },
    typography: {
      textAlign: new TextAlignClassMapper(),
      fontVariantNumeric: new FontVariantNumericClassMapper(),
      fontWeight: new FontWeightClassMapper(),
    },
  },
  thDefaults,
  TH_CATEGORIES,
  undefined,
  'layout'
);
