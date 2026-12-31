import { ComponentTheme, layoutClassMappers, focusVisibleBoxAppearance } from "../theme/common";
import type { ColProps } from "./ColProps";
import type { ColTheme } from "./ColTheme";
import { COL_CATEGORIES } from "./ColCategories";
import { colDefaults } from "./colDefaults";
import { TextAlignClassMapper } from "../theme/typography";
import { BreakpointClassMapper } from "../theme/size";
import { FlexDividedClassMapper, FocusVisibleClassMapper, GlideClassMapper } from "../theme/layout";

export const defaultColTheme = new ComponentTheme<ColProps, ColTheme>(
  "div",
  "vane-col",
  {
    ...layoutClassMappers,
    size: {
      ...layoutClassMappers.size,
      breakpoint: new BreakpointClassMapper(),
    },
    appearance: {
      ...layoutClassMappers.appearance,
      focusVisible: focusVisibleBoxAppearance,
    },
    layout: {
      ...layoutClassMappers.layout,
      focusVisible: new FocusVisibleClassMapper(),
      divided: new FlexDividedClassMapper(),
      glide: new GlideClassMapper(),
    },
    typography: {
      textAlign: new TextAlignClassMapper(),
    },
  },
  colDefaults,
  COL_CATEGORIES,
  (props: ColProps) => props.href ? "a" : "div",
  'layout'
);
