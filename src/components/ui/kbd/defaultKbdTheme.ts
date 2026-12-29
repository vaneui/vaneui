import { ComponentTheme, interactiveClassMappers } from "../theme/common";
import type { KbdProps } from "./KbdProps";
import type { KbdTheme } from "./KbdTheme";
import { KBD_CATEGORIES } from "../props/categoryBuilders";
import { PerSideBorderClassMapper } from "../theme/layout/perSideBorderClassMapper";
import { kbdDefaults } from "./kbdDefaults";

// A `border` with its own width per side, so `.vane-kbd` can set them (rules.css).
const kbdClassMappers = {
  ...interactiveClassMappers,
  layout: { ...interactiveClassMappers.layout, border: new PerSideBorderClassMapper() },
};

export const defaultKbdTheme = new ComponentTheme<KbdProps, KbdTheme>(
  "kbd",
  "vane-kbd",
  kbdClassMappers,
  kbdDefaults,
  KBD_CATEGORIES,
  undefined,
  'ui'
);
