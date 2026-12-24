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

/** Tr component props */
export type TrProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  HideProps &
  TransparentProps &
  ResponsiveProps &
  VerticalAlignProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLTableRowElement>>;
