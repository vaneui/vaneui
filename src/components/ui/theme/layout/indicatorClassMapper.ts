import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, IndicatorKey } from "../../props";

/** On a `sharp` item a shadow on the edge; a shadow bends with a round corner, so there it is a bar inside. */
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
