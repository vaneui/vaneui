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
  GapProps,
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  StrongBorderProps,
  PointerEventsProps,
  WhitespaceProps,
  ShadowProps,
  ScrollShadowProps,
  RingProps,
  ShapeProps,
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  PaddingProps,
  MarginProps,
  WidthProps,
  HeightProps,
  BreakpointProps,
  TextAlignProps,
  MinWProps,
  MinHProps,
  FontVariantNumericProps
} from "../props";

/** Container component props */
export type ContainerProps = BaseProps &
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
  GapProps &
  FlexDirectionProps &
  AppearanceProps &
  BorderProps &
  StrongBorderProps &
  PointerEventsProps &
  WhitespaceProps &
  ShadowProps &
  ScrollShadowProps &
  RingProps &
  ShapeProps &
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  PaddingProps &
  MarginProps &
  WidthProps &
  MinWProps &
  MinHProps &
  FontVariantNumericProps &
  HeightProps &
  BreakpointProps &
  TextAlignProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>>;
