import React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  FontWeightProps,
  FontStyleProps,
  TextDecorationProps,
  TextTransformProps,
  FontFamilyProps,
  TextAlignProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  VariantProps,
  ListStyleProps,
  ListPositionProps,
  GapProps,
  PaddingProps,
  TruncateProps,
  WidthProps,
  MaxWProps,
  HeightProps,
  TransparentProps,
  ResponsiveProps,
  WhitespaceProps,
  WordBreakProps,
  InheritSizeProps,
  InheritColorProps,
  InheritBgProps,
  FontVariantNumericProps
} from '../../props';

/** List component props */
export type ListProps = BaseProps &
  AsProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  TextAlignProps &
  FontVariantNumericProps &
  TruncateProps &
  ListStyleProps &
  ListPositionProps &
  GapProps &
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
  WidthProps &
  MaxWProps &
  HeightProps &
  TransparentProps &
  ResponsiveProps &
  WhitespaceProps &
  WordBreakProps &
  InheritSizeProps &
  InheritColorProps &
  InheritBgProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLElement>>;
