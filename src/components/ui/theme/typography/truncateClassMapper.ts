import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TruncateKey } from "../../props";

export class TruncateClassMapper extends BaseClassMapper implements Record<TruncateKey, string> {
  /** `text-nowrap` takes out the titles' `text-balance`, which would turn wrapping on again. */
  truncate: string = "truncate text-nowrap";
  /** Keeps a fit-width component inside its parent, so that its text can truncate. Not next to `wScreen`. */
  fitParent: string = "max-w-full";
  /** Truncate at 2 lines */
  lineClamp2: string = "line-clamp-2";
  /** Truncate at 3 lines */
  lineClamp3: string = "line-clamp-3";
  /** Truncate at 4 lines */
  lineClamp4: string = "line-clamp-4";
  /** Truncate at 5 lines */
  lineClamp5: string = "line-clamp-5";
  /** No truncation (remove truncate) */
  noTruncate: string = "line-clamp-none";

  getClasses(extractedKeys: CategoryProps): string[] {
    const classes: string[] = [];

    const truncateValue = extractedKeys?.truncate;

    if (truncateValue && truncateValue in this) {
      classes.push(this[truncateValue as TruncateKey]);
      if (truncateValue === 'truncate' && extractedKeys?.width !== 'wScreen') {
        classes.push(this.fitParent);
      }
    }

    return classes;
  }
}
