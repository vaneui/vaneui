import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TruncateKey } from "../../props";

export class TruncateClassMapper extends BaseClassMapper implements Record<TruncateKey, string> {
  /** Single line truncation with ellipsis. `text-nowrap` takes out a `text-balance` or
   *  `text-pretty` in the base classes (the titles have one): `text-wrap: balance` resets the
   *  wrap mode, so it made the line wrap again when it came after `truncate` in the stylesheet.
   *  `fitParent` goes with it. */
  truncate: string = "truncate text-nowrap";
  /** Keeps a fit-width component (Text, Title, Badge) inside its parent: with `white-space: nowrap`
   *  its fit-content width is the whole line, so it never truncated. Left out next to `wScreen`,
   *  whose `max-w-none` it would replace. */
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
