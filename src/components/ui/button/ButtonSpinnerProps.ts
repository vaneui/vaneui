import type { BaseProps, AsProps, PositionProps, DisplayProps, ItemsProps, JustifyProps, OverflowProps, HideProps } from '../props';

/** Props for the button spinner sub-theme (decorative inner element) */
export type ButtonSpinnerProps = BaseProps &
  AsProps &
  PositionProps & DisplayProps & ItemsProps & JustifyProps &
  OverflowProps & HideProps;
