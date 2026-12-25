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

type PartBase = BaseProps & AsProps & SizeProps & HideProps & ItemsProps & JustifyProps & PositionProps & DisplayProps & OverflowProps;

/** Props of the summary sub-theme (`<summary>`) */
export type AccordionSummaryProps = PartBase & GapProps & PaddingProps & ResponsiveProps & FontWeightProps & FontFamilyProps & CursorProps & TransitionProps & FocusVisibleProps;

/** Props of the content sub-theme */
export type AccordionContentProps = PartBase & GapProps & PaddingProps & ResponsiveProps & FlexDirectionProps;

/** Props of the chevron sub-theme */
export type AccordionChevronProps = BaseProps & AsProps & DisplayProps & ItemsProps & ShrinkProps;
