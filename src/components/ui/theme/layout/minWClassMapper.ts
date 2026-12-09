import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MinWKey } from "../../props";

/**
 * Minimum width of a flex or grid item. A flex item's automatic minimum width is its content's,
 * so a box with a long line of text in a Row grows past the room it has; `min-w-0` lets it shrink
 * and the text inside truncate or wrap.
 */
export class MinWClassMapper extends BaseClassMapper implements Record<MinWKey, string> {
  /** min-width: 0 */
  minW0: string = "min-w-0";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.minW ? [this[extractedKeys.minW]] : [];
  }
}
