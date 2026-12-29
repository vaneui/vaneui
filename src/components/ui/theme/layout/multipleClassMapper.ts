import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MultipleKey } from "../../props";

/** A class to style by; the component itself lets several items stay open. */
export class MultipleClassMapper extends BaseClassMapper implements Record<MultipleKey, string> {
  /** Marker for an Accordion that allows several open items */
  multiple: string = "vane-accordion-multiple";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.multiple ? [this.multiple] : [];
  }
}
