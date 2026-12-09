import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, VerticalAlignKey } from "../../props";

/**
 * Vertical alignment of table cell content. Each value sets `--vane-cell-align`, which a cell reads
 * in the stylesheet (`.vane-table-cell { vertical-align: var(--vane-cell-align) }`), so the prop
 * works the same on a Table, Thead, Tbody, Tfoot, Tr or the cell itself: the nearest one wins.
 * The classes are written out in full: the stylesheet build finds them by scanning this file.
 */
export class VerticalAlignClassMapper extends BaseClassMapper implements Record<VerticalAlignKey, string> {
  /** Cell content at the top of the row */
  alignTop: string = "[--vane-cell-align:top]";
  /** Cell content centered in the row */
  alignMiddle: string = "[--vane-cell-align:middle]";
  /** Cell content at the bottom of the row */
  alignBottom: string = "[--vane-cell-align:bottom]";
  /** The first text lines of the row's cells on one baseline */
  alignBaseline: string = "[--vane-cell-align:baseline]";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.verticalAlign;
    return value ? [this[value]] : [];
  }
}
