import { useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';
import { triggerKindOfElement } from './triggerAria';

/** The name props a popup takes from its trigger: one of `aria-labelledby` or `aria-label`. */
export type PopupNameProps = { 'aria-labelledby'?: string; 'aria-label'?: string };

type NameSource = { labelledBy: string } | { label: string };

const sameSource = (a: NameSource, b: NameSource) =>
  ('labelledBy' in a ? a.labelledBy : `\0${a.label}`) === ('labelledBy' in b ? b.labelledBy : `\0${b.label}`);

/**
 * Where a popup opened from a field (a text field, a textarea, a select or a combobox) takes its
 * name. A field referenced by `aria-labelledby` lends its value, not its label (the accessible name
 * rules read an embedded control's value), so the popup takes the field's own name instead: the
 * elements its `aria-labelledby` points at, its `aria-label`, its `<label>` elements (each given an
 * id when it has none), or its title or placeholder. Undefined when the field has no name.
 */
function fieldNameSource(field: HTMLElement, fallbackId: string): NameSource | undefined {
  const labelledBy = field.getAttribute('aria-labelledby')?.trim();
  if (labelledBy) return { labelledBy };
  const label = field.getAttribute('aria-label')?.trim();
  if (label) return { label };
  const labels = Array.from((field as HTMLInputElement).labels ?? []);
  if (labels.length > 0) {
    labels.forEach((el, i) => { if (!el.id) el.id = `${fallbackId}-label${i ? `-${i}` : ''}`; });
    return { labelledBy: labels.map(el => el.id).join(' ') };
  }
  const hint = (field.getAttribute('title') || field.getAttribute('placeholder'))?.trim();
  return hint ? { label: hint } : undefined;
}

/**
 * Names a popup after the element that opens it. Returns the props to spread on the popup, or none
 * when `enabled` is false (the popup has a name of its own).
 *
 * A button or a link names the popup with its own text: the popup's `aria-labelledby` points at it.
 * The trigger keeps the id it has; only a trigger without one is given `fallbackId`. The id is read
 * from, and when missing set on, the trigger element itself: the trigger may be wrapped (a Tooltip
 * around a Button), so the props of the element the caller holds do not say what id the real
 * element has. `declaredId` is the id those props do declare, used for the first render.
 *
 * A field lends its value, not its name, so a popup opened from one takes the field's label instead
 * (see `fieldNameSource`).
 */
export function useTriggerLabelId(
  triggerRef: RefObject<HTMLElement | null>,
  declaredId: string | undefined,
  fallbackId: string,
  enabled: boolean,
): PopupNameProps {
  const [source, setSource] = useState<NameSource>({ labelledBy: declaredId || fallbackId });

  // after every commit: the trigger element can be replaced, or its id or label changed, by a later render
  useIsomorphicLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!enabled || !trigger) return;
    const kind = triggerKindOfElement(trigger);
    let next = kind === 'field' || kind === 'combobox' ? fieldNameSource(trigger, fallbackId) : undefined;
    if (!next) {
      if (!trigger.id) trigger.id = fallbackId;
      next = { labelledBy: trigger.id };
    }
    if (!sameSource(next, source)) setSource(next);
  });

  if (!enabled) return {};
  return 'labelledBy' in source ? { 'aria-labelledby': source.labelledBy } : { 'aria-label': source.label };
}
