import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DividedKey } from "../../props";

/** Divided grid: each cell's outline fills a 1px gap; the line color resolves on the grid.
 *  A valid Input's wrapper span generates no box (display: contents), so a cell that is an Input
 *  takes the line on its <input>; :where() keeps that selector at the weight of `*:`.
 *  The classes are written out in full: the stylesheet build finds them by scanning this file. */
export class DividedClassMapper extends BaseClassMapper implements Record<DividedKey, string> {
  divided: string = "gap-px [--divided-color:var(--divider-color)] *:outline *:outline-(--divided-color) [&>:where(.vane-input-wrapper.contents)>*]:outline [&>:where(.vane-input-wrapper.contents)>*]:outline-(--divided-color)";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.divided ? [this[extractedKeys.divided]] : [];
  }
}

/**
 * Divided Row, Col and Stack: a 1px line in the divider color between each pair of children,
 * instead of the gap. The line is the start border of every child after the first (top in a column,
 * inline-start in a row, the far side when reversed); the line color resolves on the container.
 * A row that stacks below a breakpoint (mobileStack, tabletStack, laptopStack) draws its lines on
 * the start side from that width up and on top below it.
 * The classes are written out in full: the stylesheet build finds them by scanning this file.
 */
export class FlexDividedClassMapper extends BaseClassMapper implements Record<DividedKey, string> {
  divided: string = "[--divided-color:var(--divider-color)]";
  /** Lines between the children of a column */
  column: string = "*:not-first:border-t *:not-first:border-t-(--divided-color)";
  /** Lines between the children of a reversed column (later children sit above) */
  columnReverse: string = "*:not-first:border-b *:not-first:border-b-(--divided-color)";
  /** Lines between the children of a row */
  row: string = "*:not-first:border-s *:not-first:border-s-(--divided-color)";
  /** Lines between the children of a reversed row (later children sit before) */
  rowReverse: string = "*:not-first:border-e *:not-first:border-e-(--divided-color)";
  /** A row that stacks below 768px */
  mobileStackRow: string = "mobile:*:not-first:border-s mobile:*:not-first:border-s-(--divided-color) max-mobile:*:not-first:border-t max-mobile:*:not-first:border-t-(--divided-color)";
  mobileStackRowReverse: string = "mobile:*:not-first:border-e mobile:*:not-first:border-e-(--divided-color) max-mobile:*:not-first:border-t max-mobile:*:not-first:border-t-(--divided-color)";
  /** A row that stacks below 1024px */
  tabletStackRow: string = "tablet:*:not-first:border-s tablet:*:not-first:border-s-(--divided-color) max-tablet:*:not-first:border-t max-tablet:*:not-first:border-t-(--divided-color)";
  tabletStackRowReverse: string = "tablet:*:not-first:border-e tablet:*:not-first:border-e-(--divided-color) max-tablet:*:not-first:border-t max-tablet:*:not-first:border-t-(--divided-color)";
  /** A row that stacks below 1280px (laptopStack) */
  desktopStackRow: string = "desktop:*:not-first:border-s desktop:*:not-first:border-s-(--divided-color) max-desktop:*:not-first:border-t max-desktop:*:not-first:border-t-(--divided-color)";
  desktopStackRowReverse: string = "desktop:*:not-first:border-e desktop:*:not-first:border-e-(--divided-color) max-desktop:*:not-first:border-t max-desktop:*:not-first:border-t-(--divided-color)";

  getClasses(extractedKeys: CategoryProps): string[] {
    if (!extractedKeys?.divided) return [];
    const direction = extractedKeys.flexDirection ?? 'row';
    if (direction === 'column') return [this.divided, this.column];
    if (direction === 'columnReverse') return [this.divided, this.columnReverse];
    const reverse = direction === 'rowReverse';
    switch (extractedKeys.breakpoint) {
      case 'mobileStack': return [this.divided, reverse ? this.mobileStackRowReverse : this.mobileStackRow];
      case 'tabletStack': return [this.divided, reverse ? this.tabletStackRowReverse : this.tabletStackRow];
      case 'laptopStack': return [this.divided, reverse ? this.desktopStackRowReverse : this.desktopStackRow];
      default: return [this.divided, reverse ? this.rowReverse : this.row];
    }
  }
}
