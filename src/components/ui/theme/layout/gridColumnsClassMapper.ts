import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, GridColumnsKey } from "../../props";

/**
 * Grid2-6 column count. By default a grid drops to fewer columns below 1024px and 768px (the
 * `max-tablet:` and `max-mobile:` classes of each theme). `noCollapse` keeps its own count there;
 * `autoFit` replaces the count at every width with as many columns as fit into the grid's own
 * width. The track lists (`--vane-grid-all`, `--vane-grid-fit`) are declared on `.vane-grid` in
 * rules.css, from the count each grid sets (`--vane-grid-n`). The classes are written out in full:
 * the stylesheet build finds them by scanning this file.
 */
export class GridColumnsClassMapper extends BaseClassMapper implements Record<GridColumnsKey, string> {
  /** The grid's own column count below 1024px and 768px too */
  noCollapse: string = "max-tablet:grid-cols-(--vane-grid-all) max-mobile:grid-cols-(--vane-grid-all)";
  /** Columns at least --grid-min wide, as many as fit, at most the grid's count, at every width */
  autoFit: string = "grid-cols-(--vane-grid-fit) max-tablet:grid-cols-(--vane-grid-fit) max-mobile:grid-cols-(--vane-grid-fit)";

  getClasses(extractedKeys: CategoryProps): string[] {
    const key = extractedKeys?.gridColumns;
    return key ? [this[key]] : [];
  }
}
