import type { FlexLayoutComponentTheme } from "../theme/common";
import type { GlideClassMapper } from "../theme/layout";

export type ColTheme = FlexLayoutComponentTheme & {
  layout: FlexLayoutComponentTheme['layout'] & { glide: GlideClassMapper };
};
