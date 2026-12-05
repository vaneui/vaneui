import { WidthClassMapper } from "./widthClassMapper";
import type { CategoryProps, WidthKey } from "../../props";

/**
 * Width of an Input or Select (and its wrapper) that can size to its content. With `autosize`
 * the base width class (`w-full` by default) is left out, so the field takes its content width
 * from rules.css: fit-content up to the width of its container, or 100% in a browser without
 * `field-sizing`. A responsive width (`mobileWFull`) still applies below its breakpoint.
 */
export class AutosizeWidthClassMapper extends WidthClassMapper {
  getClasses(extractedKeys: CategoryProps): string[] {
    const classes = super.getClasses(extractedKeys);
    const widthValue = extractedKeys?.width;
    if (!extractedKeys?.autosize || !widthValue || !(widthValue in this)) return classes;
    const base = this[widthValue as WidthKey];
    return classes.filter(cls => cls !== base);
  }
}
