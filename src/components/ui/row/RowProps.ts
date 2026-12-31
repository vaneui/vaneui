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
  BreakpointProps,
  AppearanceProps,
  BorderProps,
  StrongBorderProps,
  PointerEventsProps,
  WhitespaceProps,
  AspectProps,
  GlideProps,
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
  PaddingProps,
  MarginProps,
  WidthProps,
  HeightProps,
  MinWProps,
  MaxWProps,
  MinHProps,
  CursorProps,
  FontVariantNumericProps,
  DividedProps
} from "../props";

/** Row component props */
export type RowProps = BaseProps &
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
  BreakpointProps &
  AppearanceProps &
  BorderProps &
  StrongBorderProps &
  PointerEventsProps &
  WhitespaceProps &
  AspectProps &
  GlideProps &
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
  PaddingProps &
  MarginProps &
  WidthProps &
  MinWProps &
  MaxWProps &
  MinHProps &
  CursorProps &
  FontVariantNumericProps &
  DividedProps &
  HeightProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>> &
  Partial<CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>>> & {
  /** URL to navigate to (renders component as anchor tag) */
  href?: string;
};
