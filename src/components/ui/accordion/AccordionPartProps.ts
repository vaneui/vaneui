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
  GapProps,
  PaddingProps,
  FontWeightProps,
  FontFamilyProps,
  CursorProps,
  TransitionProps,
  FocusVisibleProps,
  FlexDirectionProps,
  ShrinkProps,
  ResponsiveProps,
} from "../props";

type PartBase = BaseProps & SizeProps & HideProps & ItemsProps & JustifyProps & PositionProps & DisplayProps & OverflowProps;

/** Props of the summary sub-theme (`<summary>`) */
export type AccordionSummaryProps = PartBase & GapProps & PaddingProps & ResponsiveProps & FontWeightProps & FontFamilyProps & CursorProps & TransitionProps & FocusVisibleProps & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};

/** Props of the content sub-theme */
export type AccordionContentProps = PartBase & GapProps & PaddingProps & ResponsiveProps & FlexDirectionProps & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};

/** Props of the chevron sub-theme */
export type AccordionChevronProps = BaseProps & DisplayProps & ItemsProps & ShrinkProps & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
