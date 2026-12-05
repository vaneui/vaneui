import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ScrollHighlightKey } from "../../props";

/*
 * Scroll-driven effects. Each class is a marker: the effect lives in rules.css (SCROLL EFFECTS),
 * behind @supports for scroll timelines, so a browser without them renders the component as it
 * does without the prop.
 */

/** Mark highlight that sweeps in from the inline start as the mark scrolls into view */
export class ScrollHighlightClassMapper extends BaseClassMapper implements Record<ScrollHighlightKey, string> {
  /** The highlight is a gradient whose width follows a view() timeline */
  scrollHighlight: string = "vane-scroll-highlight";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.scrollHighlight ? [this.scrollHighlight] : [];
  }
}
