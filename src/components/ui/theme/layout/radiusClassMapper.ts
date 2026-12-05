import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ShapeKey } from "../../props";

/**
 * Border radius theme - outputs consumer class rounded-(--br) for rounded shapes.
 * CSS variable values (--br-unit) are now set via CSS rules
 * in vars.css using semantic classes and data attributes.
 *
 * pill and sharp shapes use fixed Tailwind classes. squircle reads its radius from
 * --br-squircle, which rules.css sets to --br, or to a larger radius with
 * `corner-shape: squircle` where the browser supports it (SQUIRCLE in rules.css).
 */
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
