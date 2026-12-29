import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, GridColumnsKey } from "../../props";

/** Column count of Grid2-6. Whole class names, since the Tailwind build finds them in this file. */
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
