import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  AppearanceProps,
  VariantProps,
  HideProps,
  TransparentProps,
  ResponsiveProps,
  VerticalAlignProps,
} from "../props";

/** Tfoot component props */
export type TfootProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  HideProps &
  TransparentProps &
  ResponsiveProps &
  VerticalAlignProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLTableSectionElement>>;
