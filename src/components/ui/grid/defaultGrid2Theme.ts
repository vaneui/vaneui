import { ComponentTheme } from "../theme/common";
import type { GridProps } from "./GridProps";
import type { GridTheme } from "./GridTheme";
import { GRID_CATEGORIES } from "../props/categoryBuilders";
import { gridDefaults } from "./gridDefaults";
import { gridSubThemes } from "./gridSubThemes";

export const defaultGrid2Theme = new ComponentTheme<GridProps, GridTheme>(
  "div",
  "vane-grid vane-grid-2 grid-cols-2 max-mobile:grid-cols-1",
  gridSubThemes(2, 1),
  gridDefaults,
  GRID_CATEGORIES,
  undefined,
  'layout'
);
