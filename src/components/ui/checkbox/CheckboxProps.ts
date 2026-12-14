import type React from 'react';
import type {
  BaseProps,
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

/** Checkbox component props */
export type CheckboxProps = BaseProps &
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
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className' | 'children'> & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
  /** Show indeterminate state (dash icon) - useful for "select all" when partially selected */
  indeterminate?: boolean;
};
