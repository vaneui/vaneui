import type { BaseComponentTheme, DefaultLayoutClassMappers } from "../theme/common";
import type { VerticalAlignClassMapper } from "../theme/layout";
import type { SimpleConsumerClassMapper } from "../theme/appearance";

export interface TheadTheme extends BaseComponentTheme {
  appearance: {
    background: SimpleConsumerClassMapper;
    text: SimpleConsumerClassMapper;
  };
  layout: DefaultLayoutClassMappers & {
    verticalAlign: VerticalAlignClassMapper;
  };
}
