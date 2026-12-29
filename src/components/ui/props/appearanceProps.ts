/**
 * Appearance props for controlling component colors
 */

export interface AppearanceProps {
  /** Primary color appearance (neutral ink, the main text color) */
  primary?: boolean;
  /** Secondary color appearance (neutral gray, a step quieter than primary) */
  secondary?: boolean;
  /** Tertiary color appearance (softer neutral gray, a step quieter than secondary) */
  tertiary?: boolean;
  /** Accent color appearance (blue) */
  accent?: boolean;
  /** Success color appearance (green) */
  success?: boolean;
  /** Danger color appearance (red) */
  danger?: boolean;
  /** Warning color appearance (amber) */
  warning?: boolean;
  /** Info color appearance (cyan) */
  info?: boolean;
  /** Take the colors of the component around it, instead of an appearance of its own */
  inheritAppearance?: boolean;
}
