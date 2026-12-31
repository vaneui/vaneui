import type { BaseProps, AsProps, DisplayProps, PositionProps, WidthProps, MaxWProps, ItemsProps, JustifyProps, HideProps, FlexProps, ShrinkProps, AlignSelfProps, AutosizeProps } from '../props';

/** Props for the select wrapper sub-theme (positions the field + overlaid chevron) */
export type SelectWrapperProps = BaseProps &
  AsProps &
  DisplayProps & PositionProps & WidthProps & MaxWProps & ItemsProps & JustifyProps & HideProps & FlexProps & ShrinkProps & AlignSelfProps & AutosizeProps;
