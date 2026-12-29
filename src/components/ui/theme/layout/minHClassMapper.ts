import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MinHKey } from "../../props";

/** `min-h-dvh` follows the visible viewport, so a page is not cut by a phone's browser bars. */
export class MinHClassMapper extends BaseClassMapper implements Record<MinHKey, string> {
  /** min-height: 100dvh */
  minHDvh: string = "min-h-dvh";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.minH ? [this[extractedKeys.minH]] : [];
  }
}
