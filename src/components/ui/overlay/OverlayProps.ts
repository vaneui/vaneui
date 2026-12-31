import type React from 'react';
import type {
  BaseProps,
  AsProps,
  CleanHTMLProps,
  SizeProps,
  HideProps,
  DisplayProps,
  PositionProps,
  OverflowProps,
  TransparentProps,
  ResponsiveProps,
  ItemsProps,
  JustifyProps,
  BlurProps,
  PointerEventsProps,
  WidthProps,
  HeightProps,
} from "../props";

/** A full-screen scrim: `transparent` hides it, `blur` blurs what is behind. No appearance, shadow or ring. */
export type OverlayProps = BaseProps &
  AsProps &
  SizeProps &
  HideProps &
  DisplayProps &
  PositionProps &
  OverflowProps &
  TransparentProps &
  ResponsiveProps &
  ItemsProps &
  JustifyProps &
  BlurProps &
  PointerEventsProps &
  WidthProps &
  HeightProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>> & {
    /** Whether overlay is visible (default: true) */
    open?: boolean;
    /** Called on a click on the scrim and on Escape */
    onClose?: () => void;
    /** Render at the end of <body> (default: true). With false and `absolute` it covers its positioned ancestor. */
    portal?: boolean;
    /** Keep DOM mounted when closed (default: false) */
    keepMounted?: boolean;
    /** Disable enter/exit animations (default: false) */
    noAnimation?: boolean;
    /** Animation duration in ms (default: 200) */
    transitionDuration?: number;
    /** Called when enter transition completes */
    onEnterComplete?: () => void;
    /** Called when exit transition completes */
    onExitComplete?: () => void;
  };
