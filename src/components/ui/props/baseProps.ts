/**
 * Base props that all components share
 */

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
 * Cleans a React HTML attributes type for intersection with component props.
 *
 * Always removes `className`/`children` (owned by BaseProps), and `color`, `content` and `prefix`:
 * React types them on every element, but there they are obsolete or metadata attributes that show
 * nothing, while they read like props (`<Button color="red">` is `<Button danger>`). A component with
 * a prop of its own by one of these names (`prefix` on Input) declares it. Pass extra
 * keys via `OmitKeys` whenever a CUSTOM prop's name collides with a native
 * HTML attribute — otherwise the intersection silently narrows the custom
 * prop's type (e.g. native `title?: string` ∩ custom `title?: ReactNode`
 * collapses to `string`).
 *
 * @example
 * type ModalProps = ... & CleanHTMLProps<React.HTMLAttributes<HTMLDivElement>, 'title'> & { title?: React.ReactNode }
 */
export type CleanHTMLProps<A, OmitKeys extends keyof A = never> =
  Omit<A, 'className' | 'children' | 'color' | 'content' | 'prefix' | OmitKeys>;
