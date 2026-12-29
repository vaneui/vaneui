import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  AppearanceProps,
  VariantProps,
  BorderProps,
  WidthProps,
  MarginProps,
  TextAlignProps,
  FontFamilyProps,
  HideProps,
  ResponsiveProps,
  StripedProps,
  HoverableProps,
  VerticalAlignProps,
  FontVariantNumericProps,
} from "../props";

/** Table component props */
export type TableProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  BorderProps &
  WidthProps &
  MarginProps &
  TextAlignProps &
  FontFamilyProps &
  HideProps &
  ResponsiveProps &
  StripedProps &
  HoverableProps &
  VerticalAlignProps &
  FontVariantNumericProps &
  // The native `border` attribute is a number and would turn our boolean into `never`.
  CleanHTMLProps<React.TableHTMLAttributes<HTMLTableElement>, 'border'>;
