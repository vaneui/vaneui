import { ComponentTheme, layoutClassMappers, focusVisibleBoxAppearance } from "../theme/common";
import type { RowProps } from "./RowProps";
import type { RowTheme } from "./RowTheme";
import { ROW_CATEGORIES } from "../props/categoryBuilders";
import { rowDefaults } from "./rowDefaults";
import { BreakpointClassMapper } from "../theme/size";
import { FlexDividedClassMapper, FocusVisibleClassMapper, GlideClassMapper } from "../theme/layout";
import { TextAlignClassMapper } from "../theme/typography";

export const defaultRowTheme = new ComponentTheme<RowProps, RowTheme>(
  "div",
  "vane-row",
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
  rowDefaults,
  ROW_CATEGORIES,
  (props: RowProps) => props.href ? "a" : "div",
  'layout'
);
