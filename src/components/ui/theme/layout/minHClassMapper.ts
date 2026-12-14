import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MinHKey } from "../../props";

/**
 * Minimum height of a box. `min-h-dvh` follows the visible viewport, so a page wrapper fills a
 * phone's screen without running under its browser bars, and still grows with its content.
 */
export class MinHClassMapper extends BaseClassMapper implements Record<MinHKey, string> {
  /** min-height: 100dvh */
  minHDvh: string = "min-h-dvh";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.minH ? [this[extractedKeys.minH]] : [];
  }
}
