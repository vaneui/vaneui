import type {
  BaseProps,
  AsProps,
  DisplayProps,
  ItemsProps,
  JustifyProps,
  JustifySelfProps,
  PositionProps,
  HideProps,
  ShapeProps,
  TransitionProps,
  PointerEventsProps
} from '../props';

/** Props for the switch thumb sub-theme (decorative sliding knob) */
export type SwitchThumbProps = BaseProps &
  AsProps &
  DisplayProps &
  ItemsProps &
  JustifyProps &
  JustifySelfProps &
  PositionProps &
  HideProps &
  ShapeProps &
  TransitionProps &
  PointerEventsProps;
