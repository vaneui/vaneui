import type { BaseProps, AsProps, SizeProps, DisplayProps, ItemsProps, JustifyProps, PositionProps, GapProps, PointerEventsProps, WhitespaceProps, FontFamilyProps, FontWeightProps, HideProps } from '../props';

/** Props for the input section sub-theme (the prefix / suffix slot of Input and Select) */
export type InputSectionProps = BaseProps &
  AsProps &
  SizeProps & DisplayProps & ItemsProps & JustifyProps & PositionProps & GapProps & PointerEventsProps & WhitespaceProps & FontFamilyProps & FontWeightProps & HideProps;
