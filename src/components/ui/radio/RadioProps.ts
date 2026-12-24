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
import type { CheckboxCheckProps } from '../checkbox/CheckboxCheckProps';

/** Radio component props */
export type RadioProps = BaseProps &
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

/** Props for the radio dot sub-theme — same decorative-overlay contract as Checkbox's check mark */
export type RadioDotProps = CheckboxCheckProps;
