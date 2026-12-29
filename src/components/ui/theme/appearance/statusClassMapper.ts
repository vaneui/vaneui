import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ValidityKey } from "../../props";

/** The danger border and ring of an invalid field. */
export class StatusClassMapper extends BaseClassMapper implements Record<ValidityKey, string> {
  /** Full-strength danger, or what `--seed-danger` gives, readable in both schemes */
  invalid: string = "border-(--vane-danger-ink) ring-(--vane-danger-ink)";

  getClasses(extractedKeys: CategoryProps): string[] {
    const classes: string[] = [];

    const value = extractedKeys?.validity;

    if (value && value in this) {
      classes.push(this[value as ValidityKey]);
    }

    return classes;
  }
}
