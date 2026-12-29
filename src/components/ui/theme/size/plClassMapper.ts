import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, PlClassKey } from "../../props";

/* Start padding of a List, so it flips in RTL. Never name the physical padding class here: Tailwind would emit it. */
export class PlClassMapper extends BaseClassMapper implements Record<PlClassKey, string> {
  /** Consumer class for reading-direction start padding */
  pl: string = "ps-(--pl)";

  getClasses(extractedKeys: CategoryProps): string[] {
    const p = extractedKeys?.padding;
    // with padding, with horizontal padding only, or with neither set, where the defaults decide
    if (p === 'padding' || p === 'paddingX' || p === undefined) {
      return [this.pl];
    }
    return [];
  }
}
