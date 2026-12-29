import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, SrOnlyKey } from "../../props";

/** A rule in rules.css outside any layer, so that no width or padding class brings the content back. */
export class SrOnlyClassMapper extends BaseClassMapper implements Record<SrOnlyKey, string> {
  /** Hide visually, keep in the accessibility tree */
  srOnly: string = "vane-sr-only";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.srOnly ? [this.srOnly] : [];
  }
}
