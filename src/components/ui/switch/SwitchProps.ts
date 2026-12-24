import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  HideProps,
  ItemsProps,
  AlignSelfProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
  FocusVisibleProps,
  ShapeProps,
  VariantProps,
  CursorProps,
  TransitionProps,
  StatusProps,
  WidthProps,
  HeightProps,
  TransparentProps,
  ResponsiveProps,
  SrOnlyProps
} from '../props';

/** Switch component props */
export type SwitchProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  AlignSelfProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  FocusVisibleProps &
  ShapeProps &
  VariantProps &
  CursorProps &
  TransitionProps &
  StatusProps &
  WidthProps &
  HeightProps &
  TransparentProps &
  ResponsiveProps &
  SrOnlyProps &
  CleanHTMLProps<React.InputHTMLAttributes<HTMLInputElement>>;
