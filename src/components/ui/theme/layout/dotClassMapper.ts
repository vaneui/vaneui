import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DotKey } from "../../props";

/**
 * Status dot drawn before a Badge's text, in the text color. It is a flex item,
 * so the Badge's gap spaces it from the text. With no text, the Badge itself
 * becomes the dot: an outline or ghost dot takes the text color, a filled one
 * keeps its fill. Its inset ring is the dot's edge, transparent unless the dot
 * alone would not show on what it sits on (the BADGE DOT EDGE in rules.css).
 */
export class DotClassMapper extends BaseClassMapper implements Record<DotKey, string> {
  /** Leading dot, half the text size, and a dot-only Badge 0.625em, each in whole pixels
   *  (`--vane-badge-dot` and `--vane-badge-dot-only`, BADGE DOT SIZE in rules.css). `vane-badge-dot`
   *  keeps a dot-only Badge a dot in a skeleton. */
  dot: string = "vane-badge-dot before:content-[''] before:size-(--vane-badge-dot) before:shrink-0 before:rounded-full before:bg-current empty:size-(--vane-badge-dot-only) empty:p-0 empty:before:hidden empty:not-data-[variant=filled]:bg-current";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.dot ? [this.dot] : [];
  }
}
