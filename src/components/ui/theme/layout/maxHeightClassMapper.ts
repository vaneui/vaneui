import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";

/** A maximum height from --max-height, with clampHeight. */
export class MaxHeightClassMapper extends BaseClassMapper {
  /** Apply size-dependent maximum height */
  clampHeight: string = "max-h-(--max-height)";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.clampHeight ? [this.clampHeight] : [];
  }
}
