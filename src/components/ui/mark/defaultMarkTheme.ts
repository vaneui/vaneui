import { ComponentTheme, interactiveClassMappers } from "../theme/common";
import type { MarkProps } from "./MarkProps";
import type { MarkTheme } from "./MarkTheme";
import { MARK_CATEGORIES } from "../props/categoryBuilders";
import { markDefaults } from "./markDefaults";
import { ScrollHighlightClassMapper } from "../theme/layout";

export const defaultMarkTheme = new ComponentTheme<MarkProps, MarkTheme>(
  "mark",
  "vane-mark",
  {
    ...interactiveClassMappers,
    layout: {
      ...interactiveClassMappers.layout,
      scrollHighlight: new ScrollHighlightClassMapper(),
    },
  },
  markDefaults,
  MARK_CATEGORIES,
  undefined,
  'ui'
);
