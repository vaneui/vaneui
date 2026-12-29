import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, VerticalAlignKey } from "../../props";

/** Sets a variable each cell reads, so the nearest prop wins. Whole class names, for the Tailwind build. */
export class VerticalAlignClassMapper extends BaseClassMapper implements Record<VerticalAlignKey, string> {
  /** Cell content at the top of the row */
  alignTop: string = "[--vane-cell-align:top]";
  /** Cell content centered in the row */
  alignMiddle: string = "[--vane-cell-align:middle]";
  /** Cell content at the bottom of the row */
  alignBottom: string = "[--vane-cell-align:bottom]";
  /** The first text lines of the row's cells on one baseline */
  alignBaseline: string = "[--vane-cell-align:baseline]";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.verticalAlign;
    return value ? [this[value]] : [];
  }
}
