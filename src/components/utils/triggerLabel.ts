import { useReducer, useRef, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';
import { triggerKindOfElement } from './triggerAria';

/** The name props a popup takes from its trigger: one of `aria-labelledby` or `aria-label`. */
export type PopupNameProps = { 'aria-labelledby'?: string; 'aria-label'?: string };

type NameSource = { labelledBy: string } | { label: string };

const sameSource = (a: NameSource, b: NameSource) =>
  ('labelledBy' in a ? a.labelledBy : `\0${a.label}`) === ('labelledBy' in b ? b.labelledBy : `\0${b.label}`);

/** The elements that name a field. By `aria-labelledby` a field lends its value, so the popup needs its label. */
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
 * Names a popup after its opener. The id is read from the element itself, which may be wrapped.
 * @param onPage whether the popup is in the page, open or kept there: only then is a new name rendered at once
 */
export function useTriggerLabelId(
  triggerRef: RefObject<HTMLElement | null>,
  declaredId: string | undefined,
  fallbackId: string,
  enabled: boolean,
  onPage: boolean,
): PopupNameProps {
  const name = useRef<NameSource>({ labelledBy: declaredId || fallbackId });
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);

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
    if (sameSource(next, name.current)) return;
    name.current = next;
    if (onPage) renderAgain();
  });

  if (!enabled) return {};
  const source = name.current;
  return 'labelledBy' in source ? { 'aria-labelledby': source.labelledBy } : { 'aria-label': source.label };
}
