import { ComponentTheme } from "../../theme/common/ComponentTheme";
import type { TypographyProps, TextTheme } from "../common";
import { TYPOGRAPHY_CATEGORIES } from "../common";
import { typographyClassMappers } from "../../theme/common/typographyClassMappers";
import { blockquoteCiteDefaults } from "./blockquoteCiteDefaults";

// The source line of a Blockquote: tertiary text on its own line, as large as the quote.
export const defaultBlockquoteCiteTheme = new ComponentTheme<TypographyProps, TextTheme>(
  "cite",
  "vane-blockquote-cite mt-(--gap)",
  typographyClassMappers,
  blockquoteCiteDefaults,
  TYPOGRAPHY_CATEGORIES,
  undefined,
  'ui'
);
