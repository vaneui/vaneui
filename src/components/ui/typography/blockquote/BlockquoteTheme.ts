import type { TextTheme } from "../common/TypographyTheme";
import type { BorderClassMapper } from "../../theme/layout/borderClassMapper";
import type { SimpleConsumerClassMapper } from "../../theme/appearance/simpleConsumerClassMapper";

/** The typography theme plus a border per side, for the accent of `borderStart`. */
export interface BlockquoteTheme extends TextTheme {
  layout: TextTheme['layout'] & { border: BorderClassMapper };
  appearance: TextTheme['appearance'] & { border: SimpleConsumerClassMapper };
}
