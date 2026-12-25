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
  IndicatorProps,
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
  TransparentProps,
  ResponsiveProps,
  CursorProps,
  TransitionProps,
  WhitespaceProps, WordBreakProps,
  WidthProps,
  HeightProps,
} from "../props";

/**
 * NavLink component props
 */
export type NavLinkProps = BaseProps &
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
  IndicatorProps &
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
  TransparentProps &
  ResponsiveProps &
  CursorProps &
  TransitionProps &
  WhitespaceProps &
  WordBreakProps &
  WidthProps &
  HeightProps &
  CleanHTMLProps<React.ButtonHTMLAttributes<HTMLButtonElement>> &
  Partial<CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>>> & {
  /** URL to navigate to (renders as anchor tag) */
  href?: string;
  /** Whether this nav link represents the current/active page */
  active?: boolean;
};
