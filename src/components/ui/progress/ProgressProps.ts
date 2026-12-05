import type React from 'react';
import type {
  BaseProps,
  SizeProps,
  AppearanceProps,
  ShapeProps,
  TransitionProps,
  OverflowProps,
  WidthProps,
  FlexProps,
  HideProps,
  MarginProps
} from "../props";

/** The value, `indeterminate` for work of unknown length, or `scrollProgress` for the page's scroll position */
export type ProgressValueProps =
  | {
    /** Current value, clamped to the range 0 to `max` */
    value: number;
    /** Work of unknown length: a bar slides along the track and no value is announced */
    indeterminate?: false;
    /** The fill follows the page's scroll position; decorative, and hidden without scroll-driven animations */
    scrollProgress?: false;
  }
  | {
    /** Ignored while `indeterminate` is set */
    value?: number;
    /** Work of unknown length: a bar slides along the track and no value is announced */
    indeterminate: true;
    /** The fill follows the page's scroll position; decorative, and hidden without scroll-driven animations */
    scrollProgress?: false;
  }
  | {
    /** Ignored while `scrollProgress` is set */
    value?: number;
    /** Ignored while `scrollProgress` is set */
    indeterminate?: boolean;
    /** The fill follows the page's scroll position, empty at the top and full at the bottom. The bar is
     *  decorative (`aria-hidden`, no value announced) and hidden in browsers without scroll-driven animations */
    scrollProgress: true;
  };

/** Progress component props */
export type ProgressProps = Omit<BaseProps, 'children'> &
  SizeProps &
  AppearanceProps &
  ShapeProps &
  TransitionProps &
  OverflowProps &
  WidthProps &
  FlexProps &
  HideProps &
  MarginProps &
  Omit<React.HTMLAttributes<HTMLDivElement>, 'className' | 'children'> &
  ProgressValueProps & {
  /** Upper bound of the range (default 100) */
  max?: number;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
