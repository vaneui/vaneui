import type { InteractiveComponentTheme, InteractiveLayoutClassMappers } from "../theme/common";
import type { MinWClassMapper } from "../theme/layout";

export interface CodeTheme extends InteractiveComponentTheme {
  layout: InteractiveLayoutClassMappers & {
    minW: MinWClassMapper;
  };
}
