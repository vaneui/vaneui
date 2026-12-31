import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, TextWrapKey } from "../../props";

/** `text-balance` evens out the lines of a heading, `text-pretty` keeps a single word off the last line. */
export class TextWrapClassMapper extends BaseClassMapper implements Record<TextWrapKey, string> {
  /** text-wrap: balance */
  textBalance: string = "text-balance";
  /** text-wrap: pretty */
  textPretty: string = "text-pretty";

  getClasses(extractedKeys: CategoryProps): string[] {
    // either class would turn wrapping on again in a text cut to one line
    if (!extractedKeys?.textWrap || extractedKeys.truncate === 'truncate') return [];
    return [this[extractedKeys.textWrap]];
  }
}
