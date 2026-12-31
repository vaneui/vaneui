import type {
  BaseTypographyComponentTheme,
  DefaultSizedLayoutClassMappers,
} from "../../theme/common/ComponentTheme";
import type { FontSizeClassMapper } from "../../theme/size/fontSizeClassMapper";
import type { LineHeightClassMapper } from "../../theme/size/lineHeightClassMapper";
import type { PlClassMapper } from "../../theme/size/plClassMapper";
import type { MaxWClassMapper } from "../../theme/layout/maxWClassMapper";
import type { SimpleConsumerClassMapper } from "../../theme/appearance/simpleConsumerClassMapper";
import type { ListStyleClassMapper } from "../../theme/list/listStyleClassMapper";
import type { ListPositionClassMapper } from "../../theme/list/listPositionClassMapper";
import type { ListGapClassMapper } from "../../theme/list/listGapClassMapper";

export interface ListTheme extends BaseTypographyComponentTheme {
  size: {
    text: FontSizeClassMapper;
    lineHeight: LineHeightClassMapper;
    paddingLeft: PlClassMapper;
  }
  appearance: {
    background: SimpleConsumerClassMapper;
    text: SimpleConsumerClassMapper;
  };
  layout: DefaultSizedLayoutClassMappers & { maxW: MaxWClassMapper };
  listStyle: ListStyleClassMapper;
  listPosition: ListPositionClassMapper;
  listGap: ListGapClassMapper;
}
