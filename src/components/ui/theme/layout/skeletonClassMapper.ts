import type { CategoryProps, SkeletonKey } from "../../props";
import { BaseClassMapper } from "../common/BaseClassMapper";

/** No text selection on a placeholder. Its look is in rules.css, by the `data-skeleton` attribute. */
export class SkeletonClassMapper extends BaseClassMapper implements Record<SkeletonKey, string> {
  /** No text selection while the content is a placeholder */
  skeleton: string = "select-none";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.skeleton ? [this.skeleton] : [];
  }
}
