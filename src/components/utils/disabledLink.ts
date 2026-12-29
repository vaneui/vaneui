import React, { useCallback } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';

// A disabled link: an <a> without href, with role and tabIndex, so it can still be found. Always an 'a'.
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

// Drops the onClick of a disabled element that has no native `disabled`, such as a span or a link without href.
export function resolveDisabledControl<T extends Record<string, unknown> & { href?: string }>(
  props: T,
  isDisabled: boolean
): T {
  const resolved = resolveDisabledLink(props, isDisabled);
  if (!isDisabled || props.href) return resolved;
  return { ...resolved, onClick: undefined };
}

/** Cancels a click on a control that is off, by its prop or a fieldset. React checks only the prop. */
export function cancelIfDisabled(
  event: { currentTarget: EventTarget | null; preventDefault(): void },
  disabled?: boolean
): boolean {
  const element = event.currentTarget as Element | null;
  if (!disabled && !element?.matches?.(':disabled')) return false;
  event.preventDefault();
  return true;
}

/** resolveDisabledControl with an onClick that runs only while the control is on, and stays stable. */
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

/** Stops a dispatched click before React sees it: React would report a change of a disabled box or radio. */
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
