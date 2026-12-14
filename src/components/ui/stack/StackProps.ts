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
  BreakpointProps,
  PaddingProps,
  MarginProps,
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
  VariantProps,
  TransparentProps,
  ResponsiveProps,
  TextAlignProps,
  WidthProps,
  HeightProps,
  MinWProps,
  MinHProps,
  CursorProps,
  FontVariantNumericProps,
  DividedProps
} from "../props";

/** Stack component props */
export type StackProps = BaseProps &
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
  PaddingProps &
  MarginProps &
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
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  TextAlignProps &
  WidthProps &
  MinWProps &
  MinHProps &
  CursorProps &
  FontVariantNumericProps &
  DividedProps &
  HeightProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> &
  Partial<Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'>> & {
  /** URL to navigate to (renders component as anchor tag) */
  href?: string;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
