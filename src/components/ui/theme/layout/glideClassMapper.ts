import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, GlideKey } from "../../props";

/** A marker class for the pill that slides between NavLinks (rules.css, only with anchor positioning). */
export class GlideClassMapper extends BaseClassMapper implements Record<GlideKey, string> {
  /** The container draws one pill for its NavLinks */
  glide: string = "vane-glide";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.glide ? [this.glide] : [];
  }
}
