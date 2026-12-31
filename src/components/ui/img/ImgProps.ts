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
  BorderProps,
  ShadowProps,
  RingProps,
  ShapeProps,
  VariantProps,
  ObjectFitProps,
  AspectProps,
  ShrinkProps,
  WidthProps,
  MaxWProps,
  HeightProps,
  TransparentProps,
  ResponsiveProps,
  FocusVisibleProps
} from '../props';

/** Img component props */
export type ImgProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  ShapeProps &
  VariantProps &
  ObjectFitProps &
  AspectProps &
  ShrinkProps &
  WidthProps &
  MaxWProps &
  HeightProps &
  TransparentProps &
  ResponsiveProps &
  FocusVisibleProps &
  CleanHTMLProps<React.ImgHTMLAttributes<HTMLImageElement>>;
