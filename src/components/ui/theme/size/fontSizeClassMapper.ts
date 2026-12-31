import { BaseClassMapper } from "../common/BaseClassMapper";
import type { CategoryProps, ResponsiveBreakpointClassKey } from "../../props";

/* --fs, or its breakpoint variables when responsive. inheritSize takes --fs-em, a share of the text around it. */
export class FontSizeClassMapper extends BaseClassMapper implements Record<ResponsiveBreakpointClassKey, string> {
  /** Base: apply font size using --fs (non-responsive) */
  base: string = "text-(length:--fs)";
  /** Desktop: apply font size using --fs-desktop */
  desktop: string = "text-(length:--fs-desktop)";
  /** Tablet: apply font size using --fs-tablet */
  tablet: string = "max-tablet:text-(length:--fs-tablet)";
  /** Mobile: apply font size using --fs-mobile */
  mobile: string = "max-mobile:text-(length:--fs-mobile)";
  /** Inherit: scale font-size relative to parent via --fs-ratio (default 1 = same as parent). */
  inherit: string = "text-(length:--fs-em)";

  responsiveClasses(): readonly string[] {
    return [this.tablet, this.mobile];
  }

  getClasses(extractedKeys: CategoryProps): string[] {
    // ComponentTheme leaves both set only where a responsive size was asked for, so that one comes first
    if (extractedKeys?.responsiveSizing === 'responsiveSizing') {
      return [this.desktop, this.tablet, this.mobile];
    }
    // inheritSize flag: cascade font-size from parent (decoupled from appearance)
    if (extractedKeys?.inheritSize === 'inheritSize') {
      return [this.inherit];
    }
    // Otherwise use simple --fs variable
    return [this.base];
  }
}
