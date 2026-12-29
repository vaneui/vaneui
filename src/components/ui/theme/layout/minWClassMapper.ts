import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MinWKey } from "../../props";

/** `min-w-0` lets a flex item get narrower than its content, so that text in it can truncate or wrap. */
export class MinWClassMapper extends BaseClassMapper implements Record<MinWKey, string> {
  /** min-width: 0 */
  minW0: string = "min-w-0";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.minW ? [this[extractedKeys.minW]] : [];
  }
}
