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
  HeightProps,
  StatusProps,
  TruncateProps,
  WhitespaceProps,
  WordBreakProps,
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
  HeightProps &
  StatusProps &
  TruncateProps &
  WhitespaceProps &
  WordBreakProps &
  AutosizeProps &
  CleanHTMLProps<React.InputHTMLAttributes<HTMLInputElement>> & {
  /** Content at the start edge inside the field: an icon, a text such as "https://", or a small button. The field reserves its width. With a section, className, width, flex grow and shrink (flex1, flexAuto, flexNone, noShrink), visibility and the sizing part of style go on the wrapper, as on Select */
  prefix?: React.ReactNode;
  /** @deprecated Use `prefix`. It does the same, and `prefix` wins when both are given. */
  startSection?: React.ReactNode;
  /** Content at the end edge inside the field: an icon, a unit such as "kg", or a small button (clear, show password, copy). The field reserves its width */
  suffix?: React.ReactNode;
  /** @deprecated Use `suffix`. It does the same, and `suffix` wins when both are given. */
  endSection?: React.ReactNode;
};
