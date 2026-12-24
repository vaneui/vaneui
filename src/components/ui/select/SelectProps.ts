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
  HeightProps &
  StatusProps &
  TruncateProps &
  WhitespaceProps &
  WordBreakProps &
  AutosizeProps &
  CleanHTMLProps<React.SelectHTMLAttributes<HTMLSelectElement>> & {
  /** Muted prompt shown until an option is picked: a first, empty option that can't be chosen again. With `required`, the empty value fails validation. Ignored with `multiple` */
  placeholder?: string;
  /** Content at the start edge inside the field, such as an icon or a short text; the field reserves its width. The end edge holds the chevron */
  prefix?: React.ReactNode;
  /** @deprecated Use `prefix`. It does the same, and `prefix` wins when both are given. */
  startSection?: React.ReactNode;
};
