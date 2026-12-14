import type React from 'react';
import type {
  BaseProps,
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
  BreakpointProps,
  AppearanceProps,
  BorderProps,
  StrongBorderProps,
  PointerEventsProps,
  WhitespaceProps,
  AspectProps,
  ShadowProps,
  ScrollShadowProps,
  ScrollFadeProps,
  RingProps,
  FocusVisibleProps,
  ShapeProps,
  PaddingProps,
  MarginProps,
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  WidthProps,
  HeightProps,
  CursorProps,
  MinWProps,
  MinHProps,
  FontVariantNumericProps
} from "../props";

/** Card component props */
export type CardProps = BaseProps &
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
  BreakpointProps &
  AppearanceProps &
  BorderProps &
  StrongBorderProps &
  PointerEventsProps &
  WhitespaceProps &
  AspectProps &
  ShadowProps &
  ScrollShadowProps &
  ScrollFadeProps &
  RingProps &
  FocusVisibleProps &
  ShapeProps &
  PaddingProps &
  MarginProps &
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  WidthProps &
  MinWProps &
  MinHProps &
  FontVariantNumericProps &
  HeightProps &
  CursorProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> &
  Partial<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'>> & {
  /** URL to navigate to (renders component as anchor tag when used with tag="a") */
  href?: string;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
