import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DisabledKey } from "../../props";

/** The not-allowed cursor of a toggle's input. It keeps the pointer for a Tooltip; the wrapper is dimmed. */
export class DisabledInteractiveClassMapper extends BaseClassMapper implements Record<DisabledKey, string> {
  /** Disabled state - the not-allowed cursor */
  disabled: string = "cursor-not-allowed";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.disabled;

    if (value && value in this) {
      return [this[value as DisabledKey]];
    }

    return [];
  }
}
