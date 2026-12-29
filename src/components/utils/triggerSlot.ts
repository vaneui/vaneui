import type React from 'react';

/** The prop a component takes its trigger from, so that a Tooltip around it moves onto that trigger. */
const slots = new WeakMap<object, string>();

export function registerTriggerSlot(component: object, prop: string): void {
  slots.set(component, prop);
}

/** The prop that holds the trigger of `element`'s component, if it renders one. */
export function triggerSlotOf(element: React.ReactElement): string | undefined {
  const type = element.type;
  return typeof type === 'function' || (typeof type === 'object' && type !== null) ? slots.get(type) : undefined;
}
