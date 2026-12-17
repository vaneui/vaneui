import type React from 'react';

/**
 * Components that render their own trigger from a prop (Menu's `trigger`, PopupTrigger's
 * `children`) register the name of that prop here. A Tooltip or PopupTrigger wrapped around one of
 * them moves onto that trigger: cloned onto the Menu itself, its ref, handlers and
 * `aria-describedby` would land on the menu's popup (or be dropped), and the button it is meant to
 * describe would get none of them.
 */
const slots = new WeakMap<object, string>();

export function registerTriggerSlot(component: object, prop: string): void {
  slots.set(component, prop);
}

/** The prop that holds the trigger of `element`'s component, if it renders one. */
export function triggerSlotOf(element: React.ReactElement): string | undefined {
  const type = element.type;
  return typeof type === 'function' || (typeof type === 'object' && type !== null) ? slots.get(type) : undefined;
}
