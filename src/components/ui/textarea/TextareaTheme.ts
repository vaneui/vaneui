import type { InputTheme } from "../input/InputTheme";
import type { ResizeClassMapper } from "../theme/layout";

/** Textarea theme: the input's mappers (autosize among them) plus the resize handle */
export interface TextareaTheme extends InputTheme {
  layout: InputTheme['layout'] & {
    resize: ResizeClassMapper;
  };
}
