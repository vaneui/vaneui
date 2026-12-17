import { useEffect, useState, type ReactElement, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';

/**
 * What the element that opens a popup is, as far as the ARIA a Menu or PopupTrigger adds to it goes:
 *
 * - `button`: a button, a link or another widget whose role takes `aria-expanded` and
 *   `aria-haspopup` (a menu item, a tab, a span with `role="button"`).
 * - `combobox`: an element with `role="combobox"`. `aria-expanded` is required on it.
 * - `field`: a text field, a textarea or a select. `aria-expanded` is not allowed on a textbox, and a
 *   native select keeps its own expanded state. A popup named after it would read its value.
 * - `other`: anything else (a `div`, a `span`, an image). It is not a widget, so it has no expanded
 *   state, and the keyboard cannot reach it.
 */
export type TriggerKind = 'button' | 'combobox' | 'field' | 'other';

/** Roles that take `aria-expanded` and `aria-haspopup` (WAI-ARIA 1.2). */
const DISCLOSURE_ROLES = new Set([
  'button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem', 'gridcell',
]);
/** Roles that hold a value a user types or picks. */
const FIELD_ROLES = new Set(['textbox', 'searchbox', 'spinbutton', 'slider', 'listbox']);
/** Input types that render a button. */
const BUTTON_INPUT_TYPES = new Set(['button', 'submit', 'reset', 'image']);

/** The kind of a trigger from its tag, role, href and input type. */
export function triggerKindOf(tag: string, role?: unknown, href?: unknown, type?: unknown): TriggerKind {
  const explicitRole = typeof role === 'string' ? role.trim().split(/\s+/)[0].toLowerCase() : '';
  if (explicitRole) {
    if (explicitRole === 'combobox') return 'combobox';
    if (DISCLOSURE_ROLES.has(explicitRole)) return 'button';
    if (FIELD_ROLES.has(explicitRole)) return 'field';
    return 'other';
  }
  switch (tag.toLowerCase()) {
    case 'button':
    case 'summary':
      return 'button';
    case 'a':
    case 'area':
      // an anchor without href is not a link, only a generic element
      return href === undefined || href === null || href === false ? 'other' : 'button';
    case 'input':
      return BUTTON_INPUT_TYPES.has(String(type ?? 'text').toLowerCase()) ? 'button' : 'field';
    case 'textarea':
    case 'select':
      return 'field';
    default:
      return 'other';
  }
}

/** The kind of a rendered element. */
export function triggerKindOfElement(el: Element): TriggerKind {
  return triggerKindOf(
    el.tagName,
    el.getAttribute('role') ?? undefined,
    el.getAttribute('href') ?? undefined,
    el.getAttribute('type') ?? undefined,
  );
}

/** The element a component renders, for the components that render a field (`Input` an `<input>`). */
const renderedTags = new WeakMap<object, string>();

/** Declares the element `component` renders, so the trigger ARIA of server markup and the first
 *  render already fits it. */
export function registerTriggerTag(component: object, tag: string): void {
  renderedTags.set(component, tag);
}

/** The kind the element a caller holds will render, before it is in the page. A component's own
 *  element is not known until it renders, so a component that has not declared it counts as a
 *  button, which is what most triggers are; the measured element corrects it before the browser
 *  paints. */
function guessTriggerKind(element: ReactElement): TriggerKind {
  const props = (element.props ?? {}) as Record<string, unknown>;
  const type = element.type;
  const tag = typeof type === 'string' ? type : (type && renderedTags.get(type));
  if (tag) return triggerKindOf(tag, props.role, props.href, props.type);
  return props.role === undefined ? 'button' : triggerKindOf('', props.role);
}

/**
 * The kind of the element `triggerRef` points at: read from the element itself after every commit,
 * because the trigger may be a component (an `Input` renders an `<input>`, a `Badge` a `<span>`) or
 * a wrapper around one (a Tooltip around a Button). Until it is in the page (and in server markup)
 * the kind is guessed from `element`.
 */
export function useTriggerKind(triggerRef: RefObject<HTMLElement | null>, element: ReactElement): TriggerKind {
  const [measured, setMeasured] = useState<TriggerKind | null>(null);
  useIsomorphicLayoutEffect(() => {
    const el = triggerRef.current;
    const kind = el ? triggerKindOfElement(el) : null;
    if (kind !== measured) setMeasured(kind);
  });
  return measured ?? guessTriggerKind(element);
}

/** Whether the trigger takes `aria-expanded` and `aria-haspopup`. */
export const takesExpandedState = (kind: TriggerKind) => kind === 'button' || kind === 'combobox';

/**
 * The `aria-haspopup` value for a popup of `role`. ARIA allows only `menu`, `listbox`, `tree`, `grid`
 * and `dialog` (and `true`, which means `menu`): an alert dialog is a dialog, a treegrid a grid, and
 * a popup of any other role (a region, a group) has no value, so its trigger is a plain disclosure
 * button with `aria-expanded` and `aria-controls`.
 */
export function hasPopupValue(role: string | undefined): 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | undefined {
  switch (role) {
    case 'dialog':
    case 'alertdialog':
      return 'dialog';
    case 'menu':
    case 'listbox':
    case 'tree':
    case 'grid':
      return role;
    case 'treegrid':
      return 'grid';
    default:
      return undefined;
  }
}

/** Says, in development, that a Menu or PopupTrigger opens from an element that is not a button. */
export function useWarnNonButtonTrigger(
  componentName: string,
  triggerRef: RefObject<HTMLElement | null>,
  kind: TriggerKind,
): void {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || kind !== 'other') return;
    const el = triggerRef.current;
    if (!el) return;
    const role = el.getAttribute('role');
    const what = `<${el.tagName.toLowerCase()}${role ? ` role="${role}"` : ''}>`;
    console.warn(
      `VaneUI: the trigger of <${componentName}> renders ${what}, which is not a button, so it gets no ` +
      'aria-expanded or aria-haspopup, and a keyboard cannot open it. Use a Button or IconButton as the ' +
      'trigger (put an Avatar or a Badge inside an IconButton or Button).',
    );
  }, [componentName, triggerRef, kind]);
}
