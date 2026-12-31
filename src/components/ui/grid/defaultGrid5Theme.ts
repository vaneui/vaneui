import { ComponentTheme } from "../theme/common";
import type { GridProps } from "./GridProps";
import type { GridTheme } from "./GridTheme";
import { GRID_CATEGORIES } from "../props/categoryBuilders";
import { gridDefaults } from "./gridDefaults";
import { gridSubThemes } from "./gridSubThemes";

export const defaultGrid5Theme = new ComponentTheme<GridProps, GridTheme>(
  "div",
  "vane-grid vane-grid-5 grid-cols-5 max-tablet:grid-cols-3 max-mobile:grid-cols-2",
  gridSubThemes(5, 2),
  gridDefaults,
  GRID_CATEGORIES,
  undefined,
  'layout'
);
