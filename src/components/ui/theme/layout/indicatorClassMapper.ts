import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, IndicatorKey } from "../../props";

/**
 * NavLink indicator. On a `sharp` item it is drawn as shadows on the edge: a start rail (a 2px
 * accent mark when active or aria-selected), or a bottom bar (accent when active or aria-selected).
 * A shadow follows the border radius, so on a rounded, pill or squircle item it would bend into a
 * crescent; there the mark is a straight bar inside the item instead, drawn by the marker class's
 * rule in `rules.css` (NAVLINK INDICATOR BARS), and the item has no rail.
 */
export class IndicatorClassMapper extends BaseClassMapper implements Record<IndicatorKey, string> {
  indicatorStart: string = "inset-shadow-[calc(var(--indicator-dir,1)*1px)_0_var(--divider-color)] data-active:inset-shadow-[calc(var(--indicator-dir,1)*2px)_0_var(--vane-accent-mark)] aria-selected:inset-shadow-[calc(var(--indicator-dir,1)*2px)_0_var(--vane-accent-mark)]";
  indicatorBottom: string = "data-active:inset-shadow-[0_-1px_var(--vane-accent-mark)] data-active:shadow-[0_1px_var(--vane-accent-mark)] aria-selected:inset-shadow-[0_-1px_var(--vane-accent-mark)] aria-selected:shadow-[0_1px_var(--vane-accent-mark)]";
  /** A short straight bar inside a rounded, pill or squircle item, on the inline start side. */
  indicatorStartBar: string = "vane-indicator-start-bar";
  /** A straight bar under the label of a rounded, pill or squircle item. */
  indicatorBottomBar: string = "vane-indicator-bottom-bar";

  getClasses(extractedKeys: CategoryProps): string[] {
    const indicator = extractedKeys?.indicator;
    if (!indicator) return [];
    if (extractedKeys?.shape === 'sharp') return [this[indicator]];
    return [indicator === 'indicatorStart' ? this.indicatorStartBar : this.indicatorBottomBar];
  }
}
