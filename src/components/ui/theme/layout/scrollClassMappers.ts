import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ScrollHighlightKey, ScrollProgressKey } from "../../props";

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

/** Progress track whose fill follows the page's scroll position */
export class ScrollProgressClassMapper extends BaseClassMapper implements Record<ScrollProgressKey, string> {
  /** The fill slides on a scroll(root) timeline; the track is hidden without scroll timelines */
  scrollProgress: string = "vane-progress-scroll";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.scrollProgress ? [this.scrollProgress] : [];
  }
}
