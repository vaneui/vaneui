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
  WidthProps,
  HeightProps,
  ResponsiveProps,
  VerticalAlignProps,
  FontVariantNumericProps,
} from "../props";

/** Td (table data cell) component props */
export type TdProps = BaseProps &
  AsProps &
  SizeProps &
  AppearanceProps &
  VariantProps &
  BorderProps &
  PaddingProps &
  TextAlignProps &
  WidthProps &
  HeightProps &
  ResponsiveProps &
  VerticalAlignProps &
  FontVariantNumericProps &
  // `align` and `valign` are obsolete and lose to the cell's own classes: textRight, alignMiddle
  CleanHTMLProps<React.TdHTMLAttributes<HTMLTableCellElement>, 'align' | 'valign'>;
