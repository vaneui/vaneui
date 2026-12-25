import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  AppearanceProps,
  VariantProps,
  TextAlignProps,
  ResponsiveProps,
} from "../props";

/** Caption component props */
export type CaptionProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  TextAlignProps &
  ResponsiveProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLTableCaptionElement>>;
