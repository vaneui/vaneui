import { ComponentTheme, layoutClassMappers, focusVisibleBoxAppearance } from "../theme/common";
import type { StackProps } from "./StackProps";
import type { StackTheme } from "./StackTheme";
import { STACK_CATEGORIES } from "../props/categoryBuilders";
import { stackDefaults } from "./stackDefaults";
import { BreakpointClassMapper } from "../theme/size";
import { FlexDividedClassMapper, FocusVisibleClassMapper } from "../theme/layout";
import { TextAlignClassMapper } from "../theme/typography";

export const defaultStackTheme = new ComponentTheme<StackProps, StackTheme>(
  "div",
  "vane-stack",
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
    },
    typography: {
      textAlign: new TextAlignClassMapper(),
    },
  },
  stackDefaults,
  STACK_CATEGORIES,
  (props: StackProps) => props.href ? "a" : "div",
  'layout'
);
