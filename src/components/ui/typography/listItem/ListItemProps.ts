import type { ReactNode } from 'react';
import type { TypographyProps } from '../common';
import type { CursorProps, LetterSpacingProps, FocusVisibleProps, MarginProps, MaxWProps } from '../../props';

/** Without the typography props ListItem has no category for, which would leak to the `<li>`. */
export type ListItemProps = Omit<
  TypographyProps,
  keyof CursorProps | keyof LetterSpacingProps | keyof FocusVisibleProps | keyof MarginProps | keyof MaxWProps
> & {
  /** Your own marker instead of the list's. Give a decorative icon `aria-hidden="true"`. */
  icon?: ReactNode;
};
