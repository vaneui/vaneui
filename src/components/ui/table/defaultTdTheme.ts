import { ComponentTheme, defaultLayoutClassMappers, borderAppearance, filledSurfaceAppearance } from "../theme/common";
import type { TdProps } from "./TdProps";
import type { TdTheme } from "./TdTheme";
import { TD_CATEGORIES } from "./TdCategories";
import { tdDefaults } from "./tdDefaults";
import { PxClassMapper, TableCellPyClassMapper, FontSizeClassMapper } from "../theme/size";
import { BorderClassMapper, WidthClassMapper, HeightClassMapper, VerticalAlignClassMapper } from "../theme/layout";
import { TextAlignClassMapper, FontVariantNumericClassMapper } from "../theme/typography";

export const defaultTdTheme = new ComponentTheme<TdProps, TdTheme>(
  "td",
  "vane-table-cell",
  {
    size: {
      px: new PxClassMapper(),
      py: new TableCellPyClassMapper(),
      fontSize: new FontSizeClassMapper(),
    },
    appearance: {
      surface: filledSurfaceAppearance,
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
    },
  },
  tdDefaults,
  TD_CATEGORIES,
  undefined,
  'layout'
);
