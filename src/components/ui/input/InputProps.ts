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
  WrapProps,
  FlexProps,
  ShrinkProps,
  AlignSelfProps,
  GapProps,
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
  FocusVisibleProps,
  ShapeProps,
  FontWeightProps,
  FontStyleProps,
  TextDecorationProps,
  TextTransformProps,
  FontFamilyProps,
  TextAlignProps,
  PaddingProps,
  VariantProps,
  CursorProps,
  TransparentProps,
  ResponsiveProps,
  TransitionProps,
  WidthProps,
  MaxWProps,
  HeightProps,
  StatusProps,
  TruncateProps,
  WhitespaceProps,
  DeprecatedWordBreakProps,
  AutosizeProps
} from '../props';

/** Input component props */
export type InputProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  WrapProps &
  FlexProps &
  ShrinkProps &
  AlignSelfProps &
  GapProps &
  FlexDirectionProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  FocusVisibleProps &
  ShapeProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  TextAlignProps &
  PaddingProps &
  VariantProps &
  CursorProps &
  TransparentProps &
  ResponsiveProps &
  TransitionProps &
  WidthProps &
  MaxWProps &
  HeightProps &
  StatusProps &
  TruncateProps &
  WhitespaceProps &
  DeprecatedWordBreakProps &
  AutosizeProps &
  CleanHTMLProps<React.InputHTMLAttributes<HTMLInputElement>> & {
  /** Content at the start, inside the field: an icon, a text such as "https://" or a small button. */
  prefix?: React.ReactNode;
  /** @deprecated Use `prefix`. It does the same, and `prefix` wins when both are given. */
  startSection?: React.ReactNode;
  /** Content at the end, inside the field: an icon, a unit such as "kg" or a small button. */
  suffix?: React.ReactNode;
  /** @deprecated Use `suffix`. It does the same, and `suffix` wins when both are given. */
  endSection?: React.ReactNode;
};
