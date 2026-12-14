import type React from 'react';
import type {
  BaseProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  PaddingProps,
  VariantProps,
  OrientationProps,
  WidthProps,
  HeightProps,
  TransparentProps,
  ResponsiveProps,
  FlexProps,
  ShrinkProps
} from "../props";

/** Divider component props */
export type DividerProps = BaseProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  PaddingProps &
  VariantProps &
  OrientationProps &
  WidthProps &
  HeightProps &
  TransparentProps &
  ResponsiveProps &
  FlexProps &
  ShrinkProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
