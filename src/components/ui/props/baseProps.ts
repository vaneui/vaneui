/** Base props that all components share */

import React from 'react';

export interface BaseProps {
  /** Additional CSS classes to merge with theme classes */
  className?: string;
  /** Component content */
  children?: React.ReactNode;
}

/** The element a component renders. */
export interface AsProps {
  /** HTML element or React component to render as: `as="nav"`, or a router's link component */
  as?: React.ElementType;
  /** @deprecated Use `as`. It renders the same, and `as` wins when both are given. */
  tag?: React.ElementType;
}

/**
 * Drops what a component declares itself, and React's `color`, `content` and `prefix`, which show nothing.
 * @example CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>, 'title'> & { title?: React.ReactNode }
 */
export type CleanHTMLProps<A, OmitKeys extends keyof A = never> =
  Omit<A, 'className' | 'children' | 'color' | 'content' | 'prefix' | OmitKeys>;
