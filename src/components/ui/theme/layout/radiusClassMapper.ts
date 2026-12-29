import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ShapeKey } from "../../props";

/** rounded reads --br, squircle --br-squircle (SQUIRCLE in rules.css); pill and sharp are fixed. */
export class RadiusClassMapper extends BaseClassMapper implements Record<ShapeKey, string> {
  /** Pill shape - fully rounded corners */
  pill: string = "rounded-full";
  /** Sharp shape - no rounded corners */
  sharp: string = "rounded-none";
  /** Rounded shape - dynamic border radius from CSS variable */
  rounded: string = "rounded-(--br)";
  /** Squircle shape - smooth corners where supported, else the rounded radius */
  squircle: string = "vane-squircle rounded-(--br-squircle)";

  getClasses(extractedKeys: CategoryProps): string[] {
    const shape = extractedKeys.shape;

    if (shape) {
      switch (shape) {
        case 'pill':
          return [this.pill];
        case 'sharp':
          return [this.sharp];
        case 'rounded':
          return [this.rounded];
        case 'squircle':
          return [this.squircle];
        default:
          return [];
      }
    }

    return [];
  }
}
