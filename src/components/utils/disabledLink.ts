import React, { useCallback } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';

// Disabled + href renders a PLACEHOLDER LINK: an <a> without href (valid
// HTML), announced as a link via role (an anchor without href has no
// implicit link role), kept focusable via tabIndex so keyboard and
// screen-reader users can still discover the disabled control — the
// aria-disabled pattern. The tag is forced to 'a', whatever `as` or `tag`
// says (a router's Link would crash without href). `disabled` stays in the
// props so the disabled styling/extraction still applies; getComponentConfig
// suppresses the native disabled attr on tags that don't support it, which
// keeps the placeholder link in the tab order. Enter/Space activation and
// clicks are blocked.
export function resolveDisabledLink<T extends Record<string, unknown> & { href?: string }>(
  props: T,
  isDisabled: boolean
): T {
  if (!isDisabled || !props.href) return props;
  const { href: _href, as: _as, ...placeholder } = props;
  return {
    ...placeholder,
    tag: 'a',
    'aria-disabled': true,
    role: 'link',
    tabIndex: (props.tabIndex as number | undefined) ?? 0,
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
      }
    },
  } as unknown as T;
}

// A disabled control keeps its pointer events, so it shows the not-allowed cursor and a Tooltip
// around it opens on hover. A native <button> runs no click while disabled, and a placeholder link
// cancels its own (above), but an element that cannot be disabled natively (a span, a div, a
// <code>, <kbd> or <mark>, a component passed as `as`) would run its onClick: it is dropped.
// Link and AccordionItem resolve their props through this; Button, IconButton, NavLink, Chip,
// Badge, Code, Kbd, Mark, Input, Textarea and Select through useDisabledControl below.
export function resolveDisabledControl<T extends Record<string, unknown> & { href?: string }>(
  props: T,
  isDisabled: boolean
): T {
  const resolved = resolveDisabledLink(props, isDisabled);
  if (!isDisabled || props.href) return resolved;
  return { ...resolved, onClick: undefined };
}

/**
 * A disabled control takes no click, by its `disabled` prop or by a <fieldset disabled> around it,
 * also a click a script dispatches (a test, an automation). React holds back the click of a native
 * control only by its prop, so a <button> or <input> that only a fieldset turned off ran its
 * onClick on a dispatched click. This checks the element when the event comes (`:disabled` knows
 * the fieldset, also one that turned disabled after mount, and leaves a control in its first
 * <legend> on): when the control is off it cancels the event and returns true, and the caller runs
 * no handler.
 */
export function cancelIfDisabled(
  event: { currentTarget: EventTarget | null; preventDefault(): void },
  disabled?: boolean
): boolean {
  const element = event.currentTarget as Element | null;
  if (!disabled && !element?.matches?.(':disabled')) return false;
  event.preventDefault();
  return true;
}

/**
 * resolveDisabledControl, and an onClick that runs only while the control is on (cancelIfDisabled),
 * kept stable while the consumer's onClick is. Button, IconButton, NavLink, Chip, Badge, Code, Kbd
 * and Mark resolve their props through this, and so do Input, Textarea and Select, whose onClick
 * (their own, or the one a Menu or PopupTrigger around them adds) goes on the field.
 */
export function useDisabledControl<T extends Record<string, unknown> & { href?: string }>(
  props: T,
  isDisabled: boolean
): T {
  const resolved = resolveDisabledControl(props, isDisabled);
  const onClick = resolved.onClick as ((event: React.MouseEvent<Element>) => void) | undefined;
  const guarded = useCallback((event: React.MouseEvent<Element>) => {
    if (!cancelIfDisabled(event)) onClick?.(event);
  }, [onClick]);
  return onClick ? { ...resolved, onClick: guarded } : resolved;
}

/**
 * A Checkbox, Radio, Switch or segment that is off takes no click a script dispatches. A browser
 * checks a disabled box or radio on a dispatched click event before any handler runs, and React
 * reports it as a change: it runs onChange even for the `disabled` prop, and onClick too under a
 * fieldset. A listener on the <input> itself cancels such a click, so the browser puts the box or
 * radio back, and keeps it from bubbling, so React sees no click and no change: it runs no onClick
 * or onChange, and its record of the checked state stays in step with the input (cancelled later,
 * in a React handler, the change was already recorded, and the next real click after the control
 * turned on again reported none). An onClickCapture runs before this listener, as it did.
 * A pointer never clicks a disabled control, and the input's own click() does nothing.
 */
export function useDisabledInputClickGuard(ref: React.RefObject<HTMLInputElement | null>): void {
  useIsomorphicLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;
    const guard = (event: MouseEvent) => {
      if (cancelIfDisabled(event)) event.stopPropagation();
    };
    input.addEventListener('click', guard);
    return () => input.removeEventListener('click', guard);
  }, [ref]);
}
