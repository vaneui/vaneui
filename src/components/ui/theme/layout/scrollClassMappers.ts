import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ScrollFadeKey, ScrollHighlightKey, ScrollProgressKey, ScrollShadowKey } from "../../props";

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

/** Layout box whose drop shadow fades in once the page scrolls */
export class ScrollShadowClassMapper extends BaseClassMapper implements Record<ScrollShadowKey, string> {
  /** The shadow follows a scroll(root) timeline over the first 32px */
  scrollShadow: string = "vane-scroll-shadow";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.scrollShadow ? [this.scrollShadow] : [];
  }
}

/** Scroll box whose edges fade out where content is scrolled away */
export class ScrollFadeClassMapper extends BaseClassMapper implements Record<ScrollFadeKey, string> {
  /** A mask on a scroll(self) timeline; on a Popup it goes on the inner scroll box */
  scrollFade: string = "vane-scroll-fade";
  /** A row (Row, or a box with `row`) scrolls and fades along the inline axis */
  inline: string = "vane-scroll-fade-inline";

  getClasses(extractedKeys: CategoryProps): string[] {
    if (!extractedKeys?.scrollFade) return [];
    const direction = extractedKeys.flexDirection;
    return direction === 'row' || direction === 'rowReverse' ? [this.scrollFade, this.inline] : [this.scrollFade];
  }
}
