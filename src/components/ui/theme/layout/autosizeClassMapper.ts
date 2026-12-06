import { BaseClassMapper } from "../common/BaseClassMapper";
import type { AutosizeKey, CategoryProps } from "../../props";

/**
 * A field that grows and shrinks with its content (`field-sizing: content`): a Textarea in
 * height, an Input with its text and a Select with its selected option in width. On the
 * wrapper of an Input or Select the class marks the wrapper that sizes to the field (rules.css).
 * A browser without `field-sizing` keeps a Textarea at its rows, with the resize handle, and an
 * Input or Select at full width (rules.css).
 */
export class AutosizeClassMapper extends BaseClassMapper implements Record<AutosizeKey, string> {
  /** Size the box from its content */
  autosize: string = "field-sizing-content";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.autosize ? [this.autosize] : [];
  }
}
