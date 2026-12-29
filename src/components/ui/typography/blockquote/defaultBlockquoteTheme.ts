import { ComponentTheme } from "../../theme/common/ComponentTheme";
import type { TypographyProps } from "../common";
import type { BorderProps } from "../../props";
import type { BlockquoteTheme } from "./BlockquoteTheme";
import { BLOCKQUOTE_CATEGORIES } from "../common";
import { typographyClassMappers } from "../../theme/common/typographyClassMappers";
import { borderAppearance } from "../../theme/common/appearanceClassMappers";
import { PerSideBorderClassMapper } from "../../theme/layout/perSideBorderClassMapper";
import { blockquoteDefaults } from "./blockquoteDefaults";

// Typography plus a border per side, which draws the accent of `borderStart`.
const blockquoteClassMappers: BlockquoteTheme = {
  ...typographyClassMappers,
  layout: { ...typographyClassMappers.layout, border: new PerSideBorderClassMapper() },
  appearance: { ...typographyClassMappers.appearance, border: borderAppearance },
};

/** Blockquote specific theme */
export const defaultBlockquoteTheme = new ComponentTheme<TypographyProps & BorderProps, BlockquoteTheme>(
  "blockquote",
  // No padding but the indent. The accent is the `borderStart` prop, 3px wide through --bw-s.
  "vane-blockquote p-0 ps-(--pl)",
  blockquoteClassMappers,
  blockquoteDefaults,
  BLOCKQUOTE_CATEGORIES,
  undefined,
  'ui'
);

/** Alias for backward compatibility */
export const blockquoteTheme = defaultBlockquoteTheme;
