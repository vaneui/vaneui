import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DisabledKey } from "../../props";

/**
 * DisabledInteractiveClassMapper gives a toggle's input (Checkbox, Radio, Switch) the not-allowed
 * cursor while disabled; its wrapper takes the opacity. The input keeps the pointer, like a
 * disabled <button>, so a Tooltip around the toggle opens on hover. A click a script dispatches is
 * cancelled by the toggle itself (`useDisabledInputClickGuard`).
 */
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
