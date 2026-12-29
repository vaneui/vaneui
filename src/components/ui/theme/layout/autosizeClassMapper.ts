import { BaseClassMapper } from "../common/BaseClassMapper";
import type { AutosizeKey, CategoryProps } from "../../props";

/** `field-sizing: content`. Without support a Textarea keeps its rows and an Input or Select its full width. */
export class AutosizeClassMapper extends BaseClassMapper implements Record<AutosizeKey, string> {
  /** Size the box from its content */
  autosize: string = "field-sizing-content";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.autosize ? [this.autosize] : [];
  }
}
