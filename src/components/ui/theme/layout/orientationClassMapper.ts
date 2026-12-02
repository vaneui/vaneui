import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, OrientationKey } from "../../props";

/**
 * A padded Divider keeps its line inside its box. The Divider is box-content, so its 1px line is
 * the content box, and the full width (or height) of a horizontal (or vertical) one would put the
 * padding along the line outside the parent. The padded side is capped at 100% less that padding
 * on both ends, so the box is as wide as the parent and the line is inset by the padding. The
 * classes follow the padding classes the Divider gets (PxClassMapper, PyClassMapper), responsive
 * ones included.
 */
const INSET = {
  horizontal: {
    base: "max-w-[calc(100%-2*var(--px))]",
    desktop: "max-w-[calc(100%-2*var(--px-desktop))]",
    tablet: "max-tablet:max-w-[calc(100%-2*var(--px-tablet))]",
    mobile: "max-mobile:max-w-[calc(100%-2*var(--px-mobile))]",
  },
  vertical: {
    base: "max-h-[calc(100%-2*var(--py))]",
    desktop: "max-h-[calc(100%-2*var(--py-desktop))]",
    tablet: "max-tablet:max-h-[calc(100%-2*var(--py-tablet))]",
    mobile: "max-mobile:max-h-[calc(100%-2*var(--py-mobile))]",
  },
} as const;

/**
 * OrientationClassMapper handles orientation styling for components like Divider.
 * Defaults to horizontal when no orientation is specified.
 */
export class OrientationClassMapper extends BaseClassMapper implements Record<OrientationKey, string> {
  /** Horizontal orientation (default) */
  horizontal: string = "h-(--bw) w-full";
  /** Vertical orientation */
  vertical: string = "w-(--bw) h-full";

  responsiveClasses(): readonly string[] {
    return [INSET.horizontal.tablet, INSET.horizontal.mobile, INSET.vertical.tablet, INSET.vertical.mobile];
  }

  getClasses(extractedKeys: CategoryProps): string[] {
    const classes: string[] = [];

    const orientationValue = extractedKeys?.orientation;

    if (orientationValue && orientationValue in this) {
      classes.push(this[orientationValue as OrientationKey]);

      // the padding along the line, with the same test as the padding mappers
      const padding = extractedKeys?.padding;
      const padded = padding === undefined || padding === 'padding'
        || padding === (orientationValue === 'horizontal' ? 'paddingX' : 'paddingY');
      if (padded) {
        const inset = INSET[orientationValue as OrientationKey];
        if (extractedKeys?.responsiveSizing === 'responsiveSizing') {
          classes.push(inset.desktop, inset.tablet, inset.mobile);
        } else {
          classes.push(inset.base);
        }
      }
    }
    // Note: Default to horizontal is handled by themeDefaults

    return classes;
  }
}
