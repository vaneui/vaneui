import type { InteractiveComponentTheme, InteractiveLayoutClassMappers } from "../theme/common";
import type { AspectClassMapper } from "../theme/layout";

export interface IconButtonTheme extends InteractiveComponentTheme {
  layout: InteractiveLayoutClassMappers & {
    aspect: AspectClassMapper;
  };
}
