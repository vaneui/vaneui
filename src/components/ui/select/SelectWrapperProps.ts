import type React from 'react';
import type { BaseProps, DisplayProps, PositionProps, WidthProps, ItemsProps, JustifyProps, HideProps, FlexProps, ShrinkProps, AlignSelfProps, AutosizeProps } from '../props';

/** Props for the select wrapper sub-theme (positions the field + overlaid chevron) */
export type SelectWrapperProps = BaseProps &
  DisplayProps & PositionProps & WidthProps & ItemsProps & JustifyProps & HideProps & FlexProps & ShrinkProps & AlignSelfProps & AutosizeProps & {
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
