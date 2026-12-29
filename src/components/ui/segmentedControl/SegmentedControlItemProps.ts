import type React from 'react';
import type {
  BaseProps,
  CleanHTMLProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  AppearanceProps,
  VariantProps,
  ShapeProps,
  PaddingProps,
  GapProps,
  FontWeightProps,
  FontStyleProps,
  TextDecorationProps,
  TextTransformProps,
  FontFamilyProps,
  CursorProps,
  TransitionProps,
  WhitespaceProps,
  DisabledProps,
} from "../props";

/** `className` and `style` go to the segment's `<label>`, `ref` and the other attributes to its radio. */
export type SegmentedControlItemProps = BaseProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  AppearanceProps &
  VariantProps &
  ShapeProps &
  PaddingProps &
  GapProps &
  FontWeightProps &
  FontStyleProps &
  TextDecorationProps &
  TextTransformProps &
  FontFamilyProps &
  CursorProps &
  TransitionProps &
  WhitespaceProps &
  DisabledProps &
  CleanHTMLProps<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value'> & {
  /** Value the control reports when this segment is selected */
  value: string;
  /** HTML element or React component to render the segment as (a `<label>` by default) */
  as?: React.ElementType;
  /** @deprecated Use `as`. It renders the same, and `as` wins when both are given. */
  tag?: React.ElementType;
};
