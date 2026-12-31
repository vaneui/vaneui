/** Font family props for controlling text font */

export interface FontFamilyProps {
  /** Sans-serif font family, the default of most components (emits font-sans) */
  fontSans?: boolean;
  /** Serif font family (emits font-serif) */
  fontSerif?: boolean;
  /** Monospace font family (emits font-mono) */
  fontMono?: boolean;
  /** Heading font family, sans by default and set with --font-heading (emits font-heading) */
  fontHeading?: boolean;
}
