import { WidthClassMapper } from "./widthClassMapper";
import type { CategoryProps, WidthKey } from "../../props";

/** With `autosize` the base width class is left out, so that the content sets the width (rules.css). */
export class AutosizeWidthClassMapper extends WidthClassMapper {
  getClasses(extractedKeys: CategoryProps): string[] {
    const classes = super.getClasses(extractedKeys);
    const widthValue = extractedKeys?.width;
    if (!extractedKeys?.autosize || !widthValue || !(widthValue in this)) return classes;
    const base = this[widthValue as WidthKey];
    return classes.filter(cls => cls !== base);
  }
}
