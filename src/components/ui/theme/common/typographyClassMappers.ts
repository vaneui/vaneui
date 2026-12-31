import { defaultSizedLayoutClassMappers, defaultTypographyClassMappers } from "./ComponentTheme";
import type { TextTheme } from "../../typography/common/TypographyTheme";
import { FontSizeClassMapper } from "../size/fontSizeClassMapper";
import { LineHeightClassMapper } from "../size/lineHeightClassMapper";
import { LetterSpacingClassMapper } from "../typography/letterSpacingClassMapper";
import { MarginClassMapper } from "../size/marginClassMapper";
import { MaxWClassMapper } from "../layout/maxWClassMapper";
import { CursorClassMapper } from "../layout/cursorClassMapper";
import { WhitespaceClassMapper } from "../layout/whitespaceClassMapper";
import { WordBreakClassMapper } from "../layout/wordBreakClassMapper";
import { SrOnlyClassMapper } from "../layout/srOnlyClassMapper";
import { FlexClassMapper } from "../layout/flexClassMapper";
import { ShrinkClassMapper } from "../layout/shrinkClassMapper";
import { TextWrapClassMapper } from "../typography/textWrapClassMapper";
import { textAppearance } from "./appearanceClassMappers";

// No background, by design. Link, List and ListItem spread this, so that a change here reaches them.
export const typographyClassMappers: TextTheme = {
  size: {
    text: new FontSizeClassMapper(),
    lineHeight: new LineHeightClassMapper(),
    letterSpacing: new LetterSpacingClassMapper(),
    margin: new MarginClassMapper(),
  },
  appearance: {
    text: textAppearance,
  },
  typography: {
    ...defaultTypographyClassMappers,
    textWrap: new TextWrapClassMapper(),
  },
  layout: {
    ...defaultSizedLayoutClassMappers,
    maxW: new MaxWClassMapper(),
    cursor: new CursorClassMapper(),
    whitespace: new WhitespaceClassMapper(),
    wordBreak: new WordBreakClassMapper(),
    srOnly: new SrOnlyClassMapper(),
    flex: new FlexClassMapper(),
    shrink: new ShrinkClassMapper(),
  },
};
