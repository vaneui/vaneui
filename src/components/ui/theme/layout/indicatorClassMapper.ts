import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, IndicatorKey } from "../../props";

/** NavLink indicator as shadows: a start rail (2px accent when active or aria-selected), or a bottom bar (accent when active or aria-selected). */
export class IndicatorClassMapper extends BaseClassMapper implements Record<IndicatorKey, string> {
  indicatorStart: string = "inset-shadow-[calc(var(--indicator-dir,1)*1px)_0_var(--divider-color)] data-active:inset-shadow-[calc(var(--indicator-dir,1)*2px)_0_var(--vane-accent-mark)] aria-selected:inset-shadow-[calc(var(--indicator-dir,1)*2px)_0_var(--vane-accent-mark)]";
  indicatorBottom: string = "data-active:inset-shadow-[0_-1px_var(--vane-accent-mark)] data-active:shadow-[0_1px_var(--vane-accent-mark)] aria-selected:inset-shadow-[0_-1px_var(--vane-accent-mark)] aria-selected:shadow-[0_1px_var(--vane-accent-mark)]";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.indicator ? [this[extractedKeys.indicator]] : [];
  }
}
