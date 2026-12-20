import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DisabledKey } from "../../props";

/**
 * DisabledInteractiveClassMapper applies cursor and pointer-events for disabled state.
 * Used on a toggle's input (Checkbox, Radio, Switch), whose wrapper handles the opacity and is what
 * the pointer meets: the toggle hands its pointer handlers (a Tooltip's) to the wrapper while
 * disabled (`splitPointerHandlers`).
 */
export class DisabledInteractiveClassMapper extends BaseClassMapper implements Record<DisabledKey, string> {
  /** Disabled state - not-allowed cursor and no pointer events */
  disabled: string = "cursor-not-allowed pointer-events-none";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.disabled;

    if (value && value in this) {
      return [this[value as DisabledKey]];
    }

    return [];
  }
}
