import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TextWrapKey } from "../../props";

/**
 * Line breaking of text: `text-balance` evens out the lines of a heading, `text-pretty` keeps a
 * single word off the last line of a paragraph.
 */
export class TextWrapClassMapper extends BaseClassMapper implements Record<TextWrapKey, string> {
  /** text-wrap: balance */
  textBalance: string = "text-balance";
  /** text-wrap: pretty */
  textPretty: string = "text-pretty";

  getClasses(extractedKeys: CategoryProps): string[] {
    return extractedKeys?.textWrap ? [this[extractedKeys.textWrap]] : [];
  }
}
