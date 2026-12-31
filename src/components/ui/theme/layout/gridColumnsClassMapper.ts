import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, GridColumnsKey, MobileColsKey, TabletColsKey } from "../../props";

// By column count, for a phone next to a tablet count: the columns, and the most columns `autoFit` may fit.
const PHONE_COLUMNS = ['', 'max-mobile:grid-cols-1', 'max-mobile:grid-cols-2', 'max-mobile:grid-cols-3', 'max-mobile:grid-cols-4'];
const PHONE_FIT = ['', 'max-mobile:[--vane-grid-n:1]', 'max-mobile:[--vane-grid-n:2]', 'max-mobile:[--vane-grid-n:3]', 'max-mobile:[--vane-grid-n:4]'];

type ColumnKey = GridColumnsKey | TabletColsKey | MobileColsKey;

/** Column count of Grid2-6. Whole class names, since the Tailwind build finds them in this file. */
export class GridColumnsClassMapper extends BaseClassMapper implements Record<ColumnKey, string> {
  /** The grid's own column count below 1024px and 768px too */
  noCollapse: string = "max-tablet:grid-cols-(--vane-grid-all) max-mobile:grid-cols-(--vane-grid-all)";
  /** Columns at least --grid-min wide, as many as fit, at most the grid's count, at every width */
  autoFit: string = "grid-cols-(--vane-grid-fit) max-tablet:grid-cols-(--vane-grid-fit) max-mobile:grid-cols-(--vane-grid-fit)";
  tabletCols1: string = "max-tablet:grid-cols-1";
  tabletCols2: string = "max-tablet:grid-cols-2";
  tabletCols3: string = "max-tablet:grid-cols-3";
  tabletCols4: string = "max-tablet:grid-cols-4";
  mobileCols1: string = "max-mobile:grid-cols-1";
  mobileCols2: string = "max-mobile:grid-cols-2";
  mobileCols3: string = "max-mobile:grid-cols-3";

  /** The columns of the grid, and those its base classes show on a phone. */
  constructor(private readonly columns: number, private readonly phoneColumns: number) {
    super();
  }

  getClasses(extractedKeys: CategoryProps): string[] {
    const { gridColumns, tabletCols, mobileCols } = extractedKeys ?? {};
    const classes: string[] = [];
    if (gridColumns) classes.push(this[gridColumns]);
    if (tabletCols) classes.push(this[tabletCols], this.phoneNextTo(tabletCols, gridColumns));
    if (mobileCols) classes.push(this[mobileCols]);
    return classes;
  }

  /** The grid's own columns on a phone, held to the tablet's count, which would reach the phone otherwise. */
  private phoneNextTo(tabletCols: TabletColsKey, gridColumns?: GridColumnsKey): string {
    const tabletCount = Number(tabletCols.slice(-1));
    if (gridColumns === 'autoFit') return PHONE_FIT[Math.min(this.columns, tabletCount)];
    return PHONE_COLUMNS[Math.min(gridColumns === 'noCollapse' ? this.columns : this.phoneColumns, tabletCount)];
  }
}
