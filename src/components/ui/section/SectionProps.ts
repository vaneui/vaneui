import type React from 'react';
import type {
  BaseProps,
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
  PaddingProps,
  MarginProps,
  BreakpointProps,
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  WidthProps,
  HeightProps,
  TextAlignProps,
  MinWProps,
  MinHProps,
  FontVariantNumericProps
} from "../props";

/** Section component props */
export type SectionProps = BaseProps &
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
  PaddingProps &
  MarginProps &
  BreakpointProps &
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  WidthProps &
  MinWProps &
  MinHProps &
  FontVariantNumericProps &
  HeightProps &
  TextAlignProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
