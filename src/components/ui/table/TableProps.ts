import type React from 'react';
import type {
  BaseProps,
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
  Omit<React.TableHTMLAttributes<HTMLTableElement>, 'className' | 'children' | 'border'> & {
    /** Custom HTML tag to render as */
    tag?: React.ElementType;
  };
