import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, DotKey } from "../../props";

/** A dot before a Badge's text; without text the Badge is the dot, with an edge (BADGE DOT EDGE in rules.css). */
export class DotClassMapper extends BaseClassMapper implements Record<DotKey, string> {
  /** Sizes from BADGE DOT SIZE in rules.css. `vane-badge-dot` keeps a dot-only Badge a dot in a skeleton. */
  dot: string = "vane-badge-dot before:content-[''] before:size-(--vane-badge-dot) before:shrink-0 before:rounded-full before:bg-current empty:size-(--vane-badge-dot-only) empty:p-0 empty:before:hidden empty:not-data-[variant=filled]:bg-current";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.dot ? [this.dot] : [];
  }
}
