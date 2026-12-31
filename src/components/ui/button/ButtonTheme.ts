import type { InteractiveComponentTheme, InteractiveLayoutClassMappers } from "../theme/common";
import type { MaxWClassMapper } from "../theme/layout";

export interface ButtonTheme extends InteractiveComponentTheme {
  layout: InteractiveLayoutClassMappers & {
    maxW: MaxWClassMapper;
  };
}
