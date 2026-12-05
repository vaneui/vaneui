import type { InteractiveComponentTheme, InteractiveLayoutClassMappers } from "../theme/common";
import type { ScrollHighlightClassMapper } from "../theme/layout";

/** Mark theme: the interactive mappers plus the scroll-driven highlight */
export interface MarkTheme extends InteractiveComponentTheme {
  layout: InteractiveLayoutClassMappers & {
    scrollHighlight: ScrollHighlightClassMapper;
  };
}
