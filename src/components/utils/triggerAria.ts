import { useEffect, useState, type ReactElement, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';

/** A `field` takes no `aria-expanded`, a `combobox` must have it, and the keyboard cannot reach an `other`. */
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

/** Tells which element `component` renders, so that its ARIA is right in the first render too. */
export function registerTriggerTag(component: object, tag: string): void {
  renderedTags.set(component, tag);
}

/** The kind before the element is in the page. A component that did not say counts as a button. */
function guessTriggerKind(element: ReactElement): TriggerKind {
  const props = (element.props ?? {}) as Record<string, unknown>;
  const type = element.type;
  const tag = typeof type === 'string' ? type : (type && renderedTags.get(type));
  if (tag) return triggerKindOf(tag, props.role, props.href, props.type);
  return props.role === undefined ? 'button' : triggerKindOf('', props.role);
}

/** Guessed from `element`, and read from the page after each commit, since a trigger may be a component. */
export function useTriggerKind(triggerRef: RefObject<HTMLElement | null>, element: ReactElement): TriggerKind {
  const [measured, setMeasured] = useState<TriggerKind | null>(null);
  const guess = guessTriggerKind(element);
  const shown = measured ?? guess;
  // renders again only where the guess was wrong, so a closed popup costs its trigger one render
  useIsomorphicLayoutEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    const kind = triggerKindOfElement(el);
    if (kind !== shown) setMeasured(kind === guess ? null : kind);
  });
  return shown;
}

/** Whether the trigger takes `aria-expanded` and `aria-haspopup`. */
export const takesExpandedState = (kind: TriggerKind) => kind === 'button' || kind === 'combobox';

/** The `aria-haspopup` for a popup's role, or none: such a trigger keeps `aria-expanded` and `aria-controls`. */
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
