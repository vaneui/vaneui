import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  TextAlignProps,
  FontFamilyProps,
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
  BreakpointProps,
  AppearanceProps,
  BorderProps,
  ShadowProps,
  RingProps,
  ShapeProps,
  PaddingProps,
  MarginProps,
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  WidthProps,
  MaxWProps,
  HeightProps
} from "../props";

/** Alert component props */
export type AlertProps = BaseProps &
  AsProps &
  TextAlignProps &
  FontFamilyProps &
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
  BreakpointProps &
  AppearanceProps &
  BorderProps &
  ShadowProps &
  RingProps &
  ShapeProps &
  PaddingProps &
  MarginProps &
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  WidthProps &
  MaxWProps &
  HeightProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>> & {
  /** Announce politely (role="status") instead of interrupting (role="alert") */
  polite?: boolean;
};
