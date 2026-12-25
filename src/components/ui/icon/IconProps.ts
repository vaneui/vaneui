import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  HideProps,
  DisplayProps,
  AppearanceProps,
  VariantProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  ShapeProps,
  PaddingProps,
  BorderProps,
  RingProps,
  ShadowProps,
  WidthProps,
  HeightProps,
  ShrinkProps,
  TransitionProps,
  TransparentProps,
} from "../props";

export type IconProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  DisplayProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  AppearanceProps &
  VariantProps &
  ShapeProps &
  PaddingProps &
  BorderProps &
  RingProps &
  ShadowProps &
  WidthProps &
  HeightProps &
  ShrinkProps &
  TransitionProps &
  TransparentProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLSpanElement>>;
