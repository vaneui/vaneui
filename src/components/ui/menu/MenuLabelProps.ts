import type React from 'react';
import type {
  InheritSizeProps,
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
  GapProps,
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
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
  TransitionProps,
  WhitespaceProps, WordBreakProps,
  WidthProps,
  HeightProps,
  ResponsiveProps,
  FocusVisibleProps,
  DisabledProps
} from "../props";

// MenuLabel is background-less by design, so TransparentProps is intentionally excluded
export type MenuLabelProps = BaseProps &
  AsProps &
  SizeProps &
  InheritSizeProps &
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
  TransitionProps &
  WhitespaceProps &
  WordBreakProps &
  WidthProps &
  HeightProps &
  ResponsiveProps &
  FocusVisibleProps &
  DisabledProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>>;
