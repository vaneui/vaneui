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

/** Tbody component props */
export type TbodyProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  HideProps &
  TransparentProps &
  ResponsiveProps &
  VerticalAlignProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLTableSectionElement>>;
