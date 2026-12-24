import type React from 'react';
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
  WrapProps,
  FlexProps,
  ShrinkProps,
  GapProps,
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
  VariantProps,
  DisabledProps,
  CursorProps,
  WidthProps,
  HeightProps,
  ResponsiveProps,
  TruncateProps,
  SrOnlyProps
} from "../props";

/** Label component props */
export type LabelProps = BaseProps &
  AsProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  TextAlignProps &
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
  GapProps &
  FlexDirectionProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  VariantProps &
  DisabledProps &
  CursorProps &
  WidthProps &
  HeightProps &
  ResponsiveProps &
  TruncateProps &
  SrOnlyProps &
  CleanHTMLProps<React.LabelHTMLAttributes<HTMLLabelElement>>;
