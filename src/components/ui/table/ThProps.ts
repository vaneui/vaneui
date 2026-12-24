import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  AppearanceProps,
  VariantProps,
  BorderProps,
  PaddingProps,
  TextAlignProps,
  FontWeightProps,
  WidthProps,
  HeightProps,
  ResponsiveProps,
  VerticalAlignProps,
  FontVariantNumericProps,
} from "../props";

/** Th (table header cell) component props */
export type ThProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  BorderProps &
  PaddingProps &
  TextAlignProps &
  FontWeightProps &
  WidthProps &
  HeightProps &
  ResponsiveProps &
  VerticalAlignProps &
  FontVariantNumericProps &
  // `align` is obsolete and loses to the cell's own class: textRight
  CleanHTMLProps<React.ThHTMLAttributes<HTMLTableCellElement>, 'align'>;
