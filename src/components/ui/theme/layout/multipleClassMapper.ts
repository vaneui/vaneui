import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, MultipleKey } from "../../props";

/**
 * Accordion `multiple`: the open items are independent. The behaviour lives in the component
 * (items share no `name`, so the browser closes nothing); the class is a styling hook.
 */
export class MultipleClassMapper extends BaseClassMapper implements Record<MultipleKey, string> {
  /** Marker for an Accordion that allows several open items */
  multiple: string = "vane-accordion-multiple";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.multiple ? [this.multiple] : [];
  }
}
