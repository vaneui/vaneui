import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ResponsiveBreakpointClassKey } from "../../props";

/** Vertical padding: --py, or its breakpoint variables when responsive. */
export class PyClassMapper extends BaseClassMapper implements Record<ResponsiveBreakpointClassKey, string> {
  /** Base: apply vertical padding using --py (non-responsive) */
  base: string = "py-(--py)";
  /** Desktop: apply vertical padding using --py-desktop */
  desktop: string = "py-(--py-desktop)";
  /** Tablet: apply vertical padding using --py-tablet */
  tablet: string = "max-tablet:py-(--py-tablet)";
  /** Mobile: apply vertical padding using --py-mobile */
  mobile: string = "max-mobile:py-(--py-mobile)";

  responsiveClasses(): readonly string[] {
    return [this.tablet, this.mobile];
  }

  getClasses(extractedKeys: CategoryProps): string[] {
    const p = extractedKeys?.padding;
    if (p === 'padding' || p === 'paddingY' || p === undefined) {
      // Use breakpoint-specific classes if responsive=true
      if (extractedKeys?.responsiveSizing === 'responsiveSizing') {
        return [this.desktop, this.tablet, this.mobile];
      }
      // Otherwise use simple --py variable
      return [this.base];
    }
    return [];
  }
}

/** A first-row cell carries its bottom line alone, so rules.css takes half a line from the padding below. */
export class TableCellPyClassMapper extends PyClassMapper {
  /** Bottom padding: --py, trimmed in a first-row cell */
  end: string = "pb-(--vane-cell-pb)";

  getClasses(extractedKeys: CategoryProps): string[] {
    const classes = super.getClasses(extractedKeys);
    return classes.includes(this.base) ? [...classes, this.end] : classes;
  }
}
