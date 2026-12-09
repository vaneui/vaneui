import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, FontVariantNumericKey } from "../../props";

/**
 * Digit spacing (font-variant-numeric). The property is inherited, so the class on a Table, a Card
 * or a layout box reaches the text inside it.
 */
export class FontVariantNumericClassMapper extends BaseClassMapper implements Record<FontVariantNumericKey, string> {
  /** Equal-width digits */
  tabularNums: string = "tabular-nums";
  /** The font's own digit widths */
  proportionalNums: string = "proportional-nums";

  getClasses(extractedKeys: CategoryProps): string[] {
    const value = extractedKeys?.fontVariantNumeric;
    return value ? [this[value]] : [];
  }
}
