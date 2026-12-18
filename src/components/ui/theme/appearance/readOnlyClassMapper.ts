import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ReadOnlyKey } from "../../props";

/**
 * ReadOnlyClassMapper handles the read-only visual treatment for form controls: the default
 * cursor. A read-only control is not dimmed, because it is still focusable and its value is read
 * (an opacity took colored field text to 2.8:1). A read-only field paints the tint of its
 * appearance instead (`[data-readonly="true"]` in rules.css), and a read-only toggle keeps its
 * colors, as a native read-only control does.
 */
export class ReadOnlyClassMapper extends BaseClassMapper implements Record<ReadOnlyKey, string> {
  /** Read-only state - default cursor */
  readOnly: string = "cursor-default";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.readOnly;
    if (value && value in this) {
      return [this[value as ReadOnlyKey]];
    }
    return [];
  }
}
