import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DividedKey } from "../../props";

/** Each cell's outline fills a 1px gap. Whole class names, since the Tailwind build finds them in this file. */
export class DividedClassMapper extends BaseClassMapper implements Record<DividedKey, string> {
  divided: string = "gap-px [--divided-color:var(--divider-color)] *:outline *:outline-(--divided-color) [&>:where(.vane-input-wrapper.contents)>*]:outline [&>:where(.vane-input-wrapper.contents)>*]:outline-(--divided-color)";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.divided ? [this[extractedKeys.divided]] : [];
  }
}

/** A start border on each child after the first. Whole class names: the Tailwind build finds them here. */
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
