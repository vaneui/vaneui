import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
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
  ShrinkProps,
  AlignSelfProps
} from "../props";

/** Divider component props */
export type DividerProps = BaseProps &
  AsProps &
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
  AlignSelfProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>>;
