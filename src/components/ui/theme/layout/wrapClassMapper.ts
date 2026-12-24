import { WrapKey } from "../../props";
import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";

export class WrapClassMapper extends BaseClassMapper implements Record<WrapKey, string> {
  /** Allow flex items to wrap to new lines */
  flexWrap: string = "flex-wrap";
  /** Prevent flex items from wrapping - keep on single line */
  flexNowrap: string = "flex-nowrap";
  /** Allow flex items to wrap in reverse order */
  flexWrapReverse: string = "flex-wrap-reverse";

  /** @deprecated Use `flexNowrap`; the two names are one field. */
  get flexNoWrap(): string { return this.flexNowrap; }
  set flexNoWrap(classes: string) { this.flexNowrap = classes; }

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.wrap ? [this[extractedKeys.wrap]] : [];
  }
}
