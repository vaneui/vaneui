import type { FlexLayoutComponentTheme } from "../theme/common";
import type { GlideClassMapper } from "../theme/layout";

export type RowTheme = FlexLayoutComponentTheme & {
  layout: FlexLayoutComponentTheme['layout'] & { glide: GlideClassMapper };
};
