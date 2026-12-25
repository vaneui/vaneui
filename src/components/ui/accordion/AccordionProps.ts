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
  FlexDirectionProps,
  AppearanceProps,
  BorderProps,
  StrongBorderProps,
  ShadowProps,
  RingProps,
  ShapeProps,
  MarginProps,
  VariantProps,
  TransparentProps,
  WidthProps,
  HeightProps,
  MultipleProps,
} from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** Accordion component props */
export type AccordionProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  FlexDirectionProps &
  AppearanceProps &
  BorderProps &
  StrongBorderProps &
  ShadowProps &
  RingProps &
  ShapeProps &
  MarginProps &
  VariantProps &
  TransparentProps &
  WidthProps &
  HeightProps &
  MultipleProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLElement>> & {
  /** Group name the items share, so the browser keeps one open (the `name` of `<details>`). Generated when omitted; ignored with `multiple` */
  name?: string;
};
