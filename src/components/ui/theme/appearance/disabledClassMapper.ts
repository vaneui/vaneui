import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DisabledKey } from "../../props";

/**
 * DisabledVisualClassMapper gives a disabled component its look on the element itself: dimmed
 * once and the not-allowed cursor. Pointer events stay on, so the cursor shows and a Tooltip
 * around it opens on hover; what blocks activation is the element's own semantics (a native
 * disabled control, a placeholder link) or the component holding back its onClick
 * (`resolveDisabledControl`, `useDisabledControl`). A cursor prop of the component's own comes later in the class list
 * and wins. A wrapper that dims the control inside it takes DisabledOpacityClassMapper instead,
 * and a toggle's <input> DisabledInteractiveClassMapper.
 */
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
