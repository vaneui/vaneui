import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";
import { bgConsumerClasses, textConsumerClass } from "../../classes/appearanceClasses";

/** Paints background and text of the `filled` variant only: outline and ghost tables are lines alone. */
export class FilledSurfaceClassMapper extends BaseClassMapper {
  filled: string = `${bgConsumerClasses.base} ${textConsumerClass}`;

  getClasses(extractedKeys: CategoryProps): string[] {
    const ownAppearance = extractedKeys?.appearance && extractedKeys.inheritColor !== 'inheritColor';
    return ownAppearance && extractedKeys.variant === 'filled' ? [this.filled] : [];
  }
}
