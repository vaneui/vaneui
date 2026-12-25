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
  // Omit the deprecated native `border` attr (number) so it doesn't collide with
  // VaneUI's boolean `border` prop and collapse the field to `never`.
  CleanHTMLProps<React.TableHTMLAttributes<HTMLTableElement>, 'border'>;
