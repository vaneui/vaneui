import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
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
  MaxWProps,
  MinHProps,
  FontVariantNumericProps
} from "../props";

/** Card component props */
export type CardProps = BaseProps &
  AsProps &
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
  MaxWProps &
  MinHProps &
  FontVariantNumericProps &
  HeightProps &
  CursorProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>> &
  Partial<CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>>> & {
  /** URL to navigate to; the card then renders as a link (`<a>`) */
  href?: string;
};
