import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ReadOnlyKey } from "../../props";

/** The default cursor. A read-only control is not dimmed, since its value is read; its gray is in rules.css. */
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
