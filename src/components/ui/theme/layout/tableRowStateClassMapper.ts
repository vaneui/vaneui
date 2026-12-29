import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, HoverableKey, StripedKey } from "../../props";

/** A marker class: the rule is in the components layer, so a fill set on a row or cell wins. */
export class StripedClassMapper extends BaseClassMapper implements Record<StripedKey, string> {
  /** Every second body row takes a tint of the text color */
  striped: string = "vane-table-striped";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.striped ? [this.striped] : [];
  }
}

/** A marker class for the row under the pointer, like StripedClassMapper. */
export class HoverableClassMapper extends BaseClassMapper implements Record<HoverableKey, string> {
  /** The hovered body row takes a tint of the text color */
  hoverable: string = "vane-table-hoverable";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.hoverable ? [this.hoverable] : [];
  }
}
