import React from 'react';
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
  VariantProps,
  ShapeProps,
  BorderProps,
  StrongBorderProps,
  PointerEventsProps,
  WhitespaceProps,
  DividedProps,
  TransparentProps,
  ResponsiveProps,
  PaddingProps,
  MarginProps,
  WidthProps,
  HeightProps,
  MinWProps,
  MaxWProps,
  MinHProps,
  FontVariantNumericProps,
  GridColumnsProps,
  TabletColsProps,
  MobileColsProps
} from '../props';

/** No breakpoint, shadow, ring or text-align props: they do nothing on a grid. Use a Card or Section around it. */
export type GridProps = BaseProps &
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
  VariantProps &
  TransparentProps &
  ResponsiveProps &
  ShapeProps &
  BorderProps &
  StrongBorderProps &
  PointerEventsProps &
  WhitespaceProps &
  DividedProps &
  PaddingProps &
  MarginProps &
  WidthProps &
  MinWProps &
  MaxWProps &
  MinHProps &
  FontVariantNumericProps &
  GridColumnsProps &
  TabletColsProps &
  MobileColsProps &
  HeightProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>>;
