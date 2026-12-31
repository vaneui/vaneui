import type {
  BaseTypographyComponentTheme,
  DefaultSizedLayoutClassMappers,
  DefaultTypographyClassMappers,
} from "../../theme/common/ComponentTheme";
import type { FontSizeClassMapper } from "../../theme/size/fontSizeClassMapper";
import type { LineHeightClassMapper } from "../../theme/size/lineHeightClassMapper";
import type { LetterSpacingClassMapper } from "../../theme/typography/letterSpacingClassMapper";
import type { MarginClassMapper } from "../../theme/size/marginClassMapper";
import type { MaxWClassMapper } from "../../theme/layout/maxWClassMapper";
import type { CursorClassMapper } from "../../theme/layout/cursorClassMapper";
import type { WhitespaceClassMapper } from "../../theme/layout/whitespaceClassMapper";
import type { WordBreakClassMapper } from "../../theme/layout/wordBreakClassMapper";
import type { SrOnlyClassMapper } from "../../theme/layout/srOnlyClassMapper";
import type { FlexClassMapper } from "../../theme/layout/flexClassMapper";
import type { ShrinkClassMapper } from "../../theme/layout/shrinkClassMapper";
import type { TextWrapClassMapper } from "../../theme/typography/textWrapClassMapper";
import type { SimpleConsumerClassMapper } from "../../theme/appearance/simpleConsumerClassMapper";

export interface TextTheme extends BaseTypographyComponentTheme {
  size: {
    text: FontSizeClassMapper;
    lineHeight: LineHeightClassMapper;
    letterSpacing: LetterSpacingClassMapper;
    margin: MarginClassMapper;
  };
  appearance: {
    text: SimpleConsumerClassMapper;
  };
  typography: DefaultTypographyClassMappers & {
    textWrap: TextWrapClassMapper;
  };
  layout: DefaultSizedLayoutClassMappers & {
    maxW: MaxWClassMapper;
    cursor: CursorClassMapper;
    whitespace: WhitespaceClassMapper;
    wordBreak: WordBreakClassMapper;
    srOnly: SrOnlyClassMapper;
    flex: FlexClassMapper;
    shrink: ShrinkClassMapper;
  };
}

/** Alias for TextTheme - used by Text, Title, SectionTitle, PageTitle, ListItem components */
export type TypographyTheme = TextTheme;
