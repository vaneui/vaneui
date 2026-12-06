import type React from 'react';
import type {
  BaseProps,
  SizeProps,
  HideProps,
  ItemsProps,
  JustifyProps,
  PositionProps,
  DisplayProps,
  OverflowProps,
  DisabledProps,
} from "../props";
import type { CleanHTMLProps } from "../props/baseProps";

/** AccordionItem component props */
export type AccordionItemProps = BaseProps &
  SizeProps &
  HideProps &
  ItemsProps &
  JustifyProps &
  PositionProps &
  DisplayProps &
  OverflowProps &
  DisabledProps &
  Omit<CleanHTMLProps<React.DetailsHTMLAttributes<HTMLDetailsElement>>, 'title' | 'open'> & {
  /** The summary: what shows when the item is closed, next to the chevron */
  title?: React.ReactNode;
  /** Open at first (uncontrolled) */
  defaultOpen?: boolean;
  /** Open state, which makes the item controlled: pair it with `onOpenChange` */
  open?: boolean;
  /** Called with the new state when the user opens or closes the item */
  onOpenChange?: (open: boolean) => void;
  /** Custom HTML tag or React component to render as */
  tag?: React.ElementType;
};
