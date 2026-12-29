import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DisabledKey } from "../../props";

/** Dimmed, with the not-allowed cursor. Pointer events stay on for a Tooltip; the component holds back clicks. */
export class DisabledVisualClassMapper extends BaseClassMapper implements Record<DisabledKey, string> {
  /** Disabled state - reduced opacity and the not-allowed cursor */
  disabled: string = "opacity-(--disabled-opacity) cursor-not-allowed";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.disabled;

    if (value && value in this) {
      return [this[value as DisabledKey]];
    }

    return [];
  }
}
