import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, OrientationKey } from "../../props";

/** A padded Divider's box is capped at 100% less its padding, so that its line stays inside the parent. */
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

/** The direction of a Divider and the like, horizontal by default. */
export class OrientationClassMapper extends BaseClassMapper implements Record<OrientationKey, string> {
  /** Horizontal orientation (default) */
  horizontal: string = "h-(--bw) w-full";
  /** Vertical orientation: 100% tall, or what rules.css sets for a Row */
  vertical: string = "w-(--bw) h-(--vane-divider-h)";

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
