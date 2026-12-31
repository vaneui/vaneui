import type { BaseProps, AsProps, DisplayProps, PositionProps, WidthProps, MaxWProps, ItemsProps, JustifyProps, HideProps, FlexProps, ShrinkProps, AlignSelfProps, AutosizeProps, DisabledProps } from '../props';

/** Props for the input wrapper sub-theme (positions the field + overlaid error icon) */
export type InputWrapperProps = BaseProps &
  AsProps &
  DisplayProps & PositionProps & WidthProps & MaxWProps & ItemsProps & JustifyProps & HideProps & FlexProps & ShrinkProps & AlignSelfProps & AutosizeProps & DisabledProps;
