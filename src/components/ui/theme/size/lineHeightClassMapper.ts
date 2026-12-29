import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, LineHeightClassKey } from "../../props";

/** --lh; with inheritSize the line height comes from the parent, unless the size is responsive. */
export class LineHeightClassMapper extends BaseClassMapper implements Record<LineHeightClassKey, string> {
  /** Consumer class for line height */
  lineHeight: string = "leading-(--lh)";
  /** Inherit: cascade line-height from nearest typography ancestor */
  inherit: string = "leading-[inherit]";

  getClasses(extractedKeys: CategoryProps): string[] {
    // the line height is inherited along with the font size
    if (extractedKeys?.inheritSize === 'inheritSize' && extractedKeys?.responsiveSizing !== 'responsiveSizing') {
      return [this.inherit];
    }
    return [this.lineHeight];
  }
}
