import { BaseClassMapper } from "../common/BaseClassMapper";
import { CategoryProps, ModeKeys } from "../../props";
import { ModeKey } from "../../props";

export class FocusVisibleClassMapper extends BaseClassMapper implements Record<ModeKey, string> {
  /** Base focus-visible styling */
  base: string = "";
  /** Focus-visible styling on hover state */
  hover: string = "";
  /** Focus-visible styling on active state */
  active: string = "";
  /** Focus-visible styling on focus state */
  focus: string = "";
  /** Focus-visible styling for keyboard navigation - outline on focus */
  focusVisible: string = "focus-visible:outline-2 focus-visible:outline-offset-2";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.focusVisible === 'focusVisible'
      ? ModeKeys.mode.map(mode => this[mode] || '').filter(Boolean)
      : [];
  }
}
/**
 * A text field's focus (Input, Select, Textarea): adds the marker class `vane-field-focus`, which the
 * FIELD FOCUS rule in rules.css reads to draw the border in the focus color with a halo. The rule is
 * unlayered so it beats the outline utilities, so it must key on this class: without `focusVisible`
 * the field has neither the ring nor the outline.
 */
export class FieldFocusVisibleClassMapper extends FocusVisibleClassMapper {
  base: string = "vane-field-focus";
}
