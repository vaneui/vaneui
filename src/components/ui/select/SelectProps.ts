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

/** Select component props */
export type SelectProps = BaseProps &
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
  CleanHTMLProps<React.SelectHTMLAttributes<HTMLSelectElement>> & {
  /** Prompt shown until an option is picked. With `required` it fails validation; ignored with `multiple`. */
  placeholder?: string;
  /** Content at the start, inside the field, such as an icon or a short text. The end holds the chevron. */
  prefix?: React.ReactNode;
  /** @deprecated Use `prefix`. It does the same, and `prefix` wins when both are given. */
  startSection?: React.ReactNode;
};
