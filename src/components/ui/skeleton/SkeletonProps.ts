import type React from 'react';
import type {
  BaseProps,
  AsProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  ShrinkProps,
  ShapeProps,
  WidthProps,
  MaxWProps,
  HeightProps,
  AspectProps,
  MarginProps,
} from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** Skeleton component props */
export type SkeletonProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  ShrinkProps &
  ShapeProps &
  WidthProps &
  MaxWProps &
  HeightProps &
  AspectProps &
  MarginProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>>;
