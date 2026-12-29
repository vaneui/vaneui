import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps } from "../../props";

/** The scrim's background, or none with `transparent`. */
export class OverlayBackgroundClassMapper extends BaseClassMapper {
  getClasses(extractedKeys: CategoryProps): string[] {
    if (extractedKeys.transparent === 'transparent') {
      return ['bg-transparent'];
    }
    return ['bg-(--overlay-bg)'];
  }
}
