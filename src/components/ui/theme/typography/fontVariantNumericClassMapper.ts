import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, FontVariantNumericKey } from "../../props";

/** Digit spacing. Inherited, so on a Table or a Card it reaches the text inside. */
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
