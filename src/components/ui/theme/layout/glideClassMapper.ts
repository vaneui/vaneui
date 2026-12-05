import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, GlideKey } from "../../props";

/**
 * Row and Col: one pill slides to the NavLink under the pointer or keyboard focus and rests on the
 * current one. A marker class: the anchor-positioning rules live in the stylesheet, inside
 * `@supports (anchor-name: --a)`, so without anchor positioning the links keep their own tints.
 */
export class GlideClassMapper extends BaseClassMapper implements Record<GlideKey, string> {
  /** The container draws one pill for its NavLinks */
  glide: string = "vane-glide";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.glide ? [this.glide] : [];
  }
}
