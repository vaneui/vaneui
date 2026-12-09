import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { VerticalAlignClassMapper } from "../theme/layout";
import type { SimpleConsumerClassMapper } from "../theme/appearance";

export interface TbodyTheme extends BaseComponentTheme {
  appearance: {
    background: SimpleConsumerClassMapper;
    text: SimpleConsumerClassMapper;
  };
  layout: DefaultLayoutClassMappers & {
    verticalAlign: VerticalAlignClassMapper;
  };
}
