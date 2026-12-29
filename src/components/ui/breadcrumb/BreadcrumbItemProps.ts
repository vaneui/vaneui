import type React from 'react';
import type {
  BaseProps,
  FontWeightProps,
  FocusVisibleProps,
  TransitionProps,
  WhitespaceProps,
  CursorProps,
} from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** BreadcrumbItem component props */
export type BreadcrumbItemProps = BaseProps &
  FontWeightProps &
  FocusVisibleProps &
  TransitionProps &
  WhitespaceProps &
  CursorProps &
  CleanHTMLProps<React.HTMLAttributes<HTMLElement>> &
  Partial<CleanHTMLProps<React.AnchorHTMLAttributes<HTMLAnchorElement>>> & {
  /** Link target; without it the item is plain text */
  href?: string;
  /** The page the user is on (`aria-current="page"`). The last item, unless another one sets it. */
  current?: boolean;
  /** HTML element or React component to render as, such as a router's Link */
  as?: React.ElementType;
  /** @deprecated Use `as`. It renders the same, and `as` wins when both are given. */
  tag?: React.ElementType;
};
