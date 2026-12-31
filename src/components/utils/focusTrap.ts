import { useEffect, useRef, RefObject } from 'react';
import { findOverlayOpener, getOpenAnchoredOverlays, hasOverlayOpener, isInClosedOverlay, setOverlayOpener } from './overlayStack';
import { useFocusedAtOpen } from './focusedAtOpen';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  'details > summary:first-of-type',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

// The parent as rendered: the slot of a slotted element, or the host of a shadow root.
function flatParent(el: Element): Element | null {
  if (el.assignedSlot) return el.assignedSlot;
  if (el.parentElement) return el.parentElement;
  const root = el.getRootNode();
  return typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot ? root.host : null;
}

// Whether `node` is `container` or inside it, also through shadow roots and slots.
function containsFlat(container: Element, node: Element | null): boolean {
  for (let el: Element | null = node; el; el = flatParent(el)) {
    if (el === container) return true;
  }
  return false;
}

// Matched but not focusable: inert, disabled by a fieldset, or in a closed <details>.
function isBlocked(el: HTMLElement): boolean {
  if (el.matches(':disabled')) return true;
  let child: Element = el;
  for (let parent: Element | null = el; parent; child = parent, parent = flatParent(parent)) {
    if (parent.hasAttribute('inert')) return true;
    if (parent !== el && parent instanceof HTMLDetailsElement && !parent.open
      && child !== parent.querySelector(':scope > summary')) return true;
  }
  return false;
}

// Candidates in Tab order, with shadow roots and slots replaced by what they show.
function collectFocusable(elements: Element[], out: HTMLElement[]): void {
  for (const el of elements) {
    if (typeof HTMLSlotElement !== 'undefined' && el instanceof HTMLSlotElement) {
      const assigned = el.assignedElements({ flatten: true });
      collectFocusable(assigned.length > 0 ? assigned : Array.from(el.children), out);
      continue;
    }
    if (el instanceof HTMLElement && el.matches(FOCUSABLE_SELECTOR)) out.push(el);
    collectFocusable(Array.from((el.shadowRoot ?? el).children), out);
  }
}

// Whether an element is rendered. A fixed one never has an offset parent, so its box decides.
function isRendered(el: HTMLElement): boolean {
  if (el.offsetParent !== null) return true;
  return getComputedStyle(el).position === 'fixed' && el.getClientRects().length > 0;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const elements: HTMLElement[] = [];
  collectFocusable(Array.from((container.shadowRoot ?? container).children), elements);
  return elements.filter(
    (el) => isRendered(el) && getComputedStyle(el).visibility !== 'hidden' && !isBlocked(el)
  );
}

// The focused element itself, inside the open shadow roots that the document only reports as their host.
function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

// An editing host or a <summary> may report -1 without a tabindex attribute, though Tab stops on it.
const tabIndexOf = (el: HTMLElement): number => (el.hasAttribute('tabindex') ? el.tabIndex : 0);

// A named radio belongs to the group of radios with the same name in the same form.
function radioGroupOf(el: Element, candidates: HTMLElement[]): HTMLInputElement[] | null {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return null;
  return candidates.filter(
    (other): other is HTMLInputElement =>
      other instanceof HTMLInputElement && other.type === 'radio' && other.name === el.name && other.form === el.form
  );
}

// The elements Tab stops on, in order. A radio group is one stop: the checked radio, or else the first.
export function getTabStops(container: HTMLElement): HTMLElement[] {
  const elements = getFocusableElements(container).filter((el) => tabIndexOf(el) >= 0);
  return elements.filter((el) => {
    const group = radioGroupOf(el, elements);
    if (!group) return true;
    return el === (group.find((r) => r.checked) ?? group[0]);
  });
}

// A popup is rendered at the end of <body>, but in the Tab order it comes right after its opener.

/** Whether `a` comes after `b` in the document and is not inside it. */
function follows(a: Element, b: Element): boolean {
  return !b.contains(a) && !!(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** The Tab stops in `container`, each open popup's right after its opener. Popups from outside are left out. */
export function getTabSequence(container: HTMLElement): HTMLElement[] {
  const popups = getOpenAnchoredOverlays();
  if (popups.length === 0) return getTabStops(container);
  // the popup each popup was opened from: the innermost other popup that holds its anchor
  const parentOf = (p: { el: HTMLElement; anchor: HTMLElement }) => {
    let parent: HTMLElement | null = null;
    for (const q of popups) {
      if (q.el !== p.el && containsFlat(q.el, p.anchor) && (!parent || containsFlat(parent, q.el))) parent = q.el;
    }
    return parent;
  };
  const seen = new Set<HTMLElement>();
  const build = (root: HTMLElement, rootIsPopup: boolean): HTMLElement[] => {
    seen.add(root);
    // popup content is placed by its opener, not where it sits in the document
    const stops = getTabStops(root).filter((el) => !popups.some((p) => p.el !== root && containsFlat(p.el, el)));
    const children = popups.filter((p) => !seen.has(p.el)
      && (rootIsPopup ? parentOf(p) === root : parentOf(p) === null && containsFlat(root, p.anchor)));
    if (children.length === 0) return stops;
    const out: HTMLElement[] = [];
    let i = 0;
    const placed = children.map((child) => {
      const at = stops.findIndex((el) => follows(el, child.anchor));
      return { at: at === -1 ? stops.length : at, child };
    });
    for (; i <= stops.length; i++) {
      for (const { at, child } of placed) if (at === i && !seen.has(child.el)) out.push(...build(child.el, true));
      if (i < stops.length) out.push(stops[i]);
    }
    return out;
  };
  const isPopup = popups.some((p) => p.el === container);
  return build(container, isPopup);
}

/** Moves Tab in and out of open popups. Runs last and in every engine, since Firefox wraps inside the popup. */
function handlePopupTabOrder(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (getOpenAnchoredOverlays().length === 0) return;
  const active = deepActiveElement();
  if (!(active instanceof HTMLElement) || active === document.body) return;
  const step = event.shiftKey ? -1 : 1;
  const sequence = getTabSequence(document.body);
  const at = sequence.indexOf(active);
  if (at === -1) return;
  const target = sequence[at + step];
  if (!target) return;
  const documentOrder = getTabStops(document.body);
  if (documentOrder[documentOrder.indexOf(active) + step] === target) return;
  event.preventDefault();
  target.focus();
}

let popupTabOrderUsers = 0;

/** Keep the popup Tab order while a popup is open. */
export function retainPopupTabOrder(): () => void {
  if (typeof window === 'undefined') return () => {};
  if (popupTabOrderUsers++ === 0) window.addEventListener('keydown', handlePopupTabOrder);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--popupTabOrderUsers === 0) window.removeEventListener('keydown', handlePopupTabOrder);
  };
}

// Any radio of a group stands for the group's stop: Shift+Tab enters an unchecked group on its last.
function isAtStop(active: Element | null, stop: HTMLElement, container: HTMLElement): boolean {
  if (active === stop) return true;
  if (!active || !containsFlat(container, active)) return false;
  const group = radioGroupOf(stop, getFocusableElements(container));
  return !!group && group.includes(active as HTMLInputElement);
}

/** Focus the first or last stop, or the container. For the focus guards, which catch Tab from an iframe. */
export function focusEdgeStop(container: HTMLElement, edge: 'first' | 'last'): void {
  const stops = getTabSequence(container);
  const target = edge === 'first' ? stops[0] : stops[stops.length - 1];
  if (target) {
    target.focus();
  } else {
    container.setAttribute('tabindex', '-1');
    container.focus();
  }
}

// The containers of the focus traps that are on, the latest last.
const activeTraps: HTMLElement[] = [];

/** The stop Tab reaches once the elements `leaving` picks are gone, as when a menu closes on that Tab. */
export function getTabStopFrom(
  from: HTMLElement,
  backwards: boolean,
  leaving?: (el: HTMLElement) => boolean,
): HTMLElement | null {
  const step = backwards ? -1 : 1;
  const stopsOf = (container: HTMLElement) => {
    const stops = getTabSequence(container);
    return leaving ? stops.filter((el) => el === from || !leaving(el)) : stops;
  };
  for (let i = activeTraps.length - 1; i >= 0; i--) {
    const stops = stopsOf(activeTraps[i]);
    const at = stops.indexOf(from);
    if (at !== -1) return stops[(at + step + stops.length) % stops.length];
  }
  const stops = stopsOf(document.body);
  const at = stops.indexOf(from);
  return at === -1 ? null : stops[at + step] ?? null;
}

export interface FocusTrapOptions {
  returnFocus?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  /** A `skeleton` placeholder takes no focus. When it goes, the initial focus runs again unless focus moved. */
  contentPending?: boolean;
}

// Where a trap's initial focus landed, so a later pass can tell whether the user has moved it since.
const initialLandings = new WeakMap<HTMLElement, Element | null>();

// What a person types into or chooses from, and not a button.
const FIELD_SELECTOR = [
  'input:not([type="hidden"], [type="button"], [type="submit"], [type="reset"], [type="image"])',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
].join(', ');

/** Whether no scroll box in `container` cuts `el` off, so that focus on it scrolls nothing. */
function isInView(el: HTMLElement, container: HTMLElement): boolean {
  const { top, bottom } = el.getBoundingClientRect();
  for (let box = flatParent(el); box && containsFlat(container, box); box = flatParent(box)) {
    if (getComputedStyle(box).overflowY === 'visible') continue;
    const edges = box.getBoundingClientRect();
    // a pixel for the border and for rounding
    if (top < edges.top - 1 || bottom > edges.bottom + 1) return false;
  }
  return true;
}

// Focus initialFocus, or else the first form field if it is in view, or the first focusable element, or the container.
function focusInitial(container: HTMLElement, initialFocus?: RefObject<HTMLElement | null>): void {
  const target = initialFocus?.current;
  if (target) {
    target.focus();
    if (containsFlat(target, deepActiveElement())) {
      initialLandings.set(container, deepActiveElement());
      return;
    }
  }
  const elements = getFocusableElements(container);
  const field = getTabStops(container).find((el) => el.matches(FIELD_SELECTOR));
  if (field && isInView(field, container)) {
    field.focus({ preventScroll: true });
  } else if (elements.length > 0) {
    elements[0].focus();
  } else {
    // fallback: make container itself focusable
    container.setAttribute('tabindex', '-1');
    container.focus();
  }
  initialLandings.set(container, deepActiveElement());
}

/** The initial focus again, for content that has just loaded. Focus the user moved stays where it is. */
export function refocusInitial(container: HTMLElement, initialFocus?: RefObject<HTMLElement | null>): void {
  const active = deepActiveElement();
  const idle = !active || active === container || !containsFlat(container, active)
    || active === initialLandings.get(container);
  if (idle) focusInitial(container, initialFocus);
}

// Where focus may go back to, nearest first: a menu item is gone by then, so its trigger stands in for it.
function getReturnTargets(trigger: Element | null): HTMLElement[] {
  const targets: HTMLElement[] = [];
  let el: Element | null = trigger;
  while (el instanceof HTMLElement && el !== document.body && !targets.includes(el)) {
    targets.push(el);
    el = findOverlayOpener(el);
  }
  return targets;
}

function restoreFocus(targets: HTMLElement[]): void {
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    // gone, or inside an overlay that has closed since (hidden, or about to unmount)
    if (!target.isConnected || isInClosedOverlay(target)) continue;
    // the original trigger keeps the browser's default scrolling; a stand-in must not move the page
    target.focus(i === 0 ? undefined : { preventScroll: true });
    if (document.activeElement === target) return;
  }
  // Nothing to go back to: any other element would scroll the page and lose the user's place.
}

export function createFocusTrap(
  container: HTMLElement,
  triggerElement: Element | null,
  options?: FocusTrapOptions
): () => void {
  const { returnFocus = true, initialFocus } = options || {};
  const returnTargets = getReturnTargets(triggerElement);
  activeTraps.push(container);

  const firstFocusFrame = requestAnimationFrame(() => {
    // Content that placed focus itself (an autoFocus field) keeps it; an explicit initialFocus wins.
    if (!initialFocus?.current && containsFlat(container, deepActiveElement())) {
      initialLandings.set(container, deepActiveElement());
      return;
    }
    focusInitial(container, initialFocus);
  });

  function handleKeyDown(event: KeyboardEvent): void {
    // a Tab some other handler has already taken (and moved focus for) is not the trap's
    if (event.key !== 'Tab' || event.defaultPrevented) return;

    // a popup opened from the dialog counts as part of it, after the control that opened it
    const elements = getTabSequence(container);
    // with nothing to focus in it, the dialog itself keeps Tab
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];
    // inside an open shadow root the document only reports the host
    const active = deepActiveElement();

    // from the container itself, Tab goes to the first element and Shift+Tab to the last
    if (active === container) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && isAtStop(active, first, container)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && isAtStop(active, last, container)) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', handleKeyDown);

  return () => {
    cancelAnimationFrame(firstFocusFrame);
    document.removeEventListener('keydown', handleKeyDown);
    const at = activeTraps.lastIndexOf(container);
    if (at !== -1) activeTraps.splice(at, 1);
    if (returnFocus) restoreFocus(returnTargets);
  };
}

export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  options?: FocusTrapOptions
): void {
  const triggerRef = useRef<Element | null>(null);
  // by the time the effect below runs, content that focuses itself (autoFocus) has moved focus
  const focusedAtOpenRef = useFocusedAtOpen(enabled);

  useEffect(() => {
    if (enabled && containerRef.current) {
      const container = containerRef.current;
      const active = document.activeElement;
      triggerRef.current = active && container.contains(active) ? focusedAtOpenRef.current : active;
      // lets a dialog opened from this one find its way back; a popup has already recorded its anchor
      if (!hasOverlayOpener(container)) {
        setOverlayOpener(container, () => {
          const trigger = triggerRef.current;
          return trigger instanceof HTMLElement && trigger !== document.body ? trigger : null;
        });
      }
      return createFocusTrap(container, triggerRef.current, options);
    }
  }, [enabled, containerRef, options?.returnFocus, options?.initialFocus]);

  // a placeholder that has loaded gets the initial focus it could not take when the trap opened
  const pending = !!options?.contentPending;
  const wasPendingRef = useRef(pending);
  useEffect(() => {
    const wasPending = wasPendingRef.current;
    wasPendingRef.current = pending;
    if (wasPending && !pending && enabled && containerRef.current) {
      refocusInitial(containerRef.current, options?.initialFocus);
    }
  }, [pending, enabled, containerRef, options?.initialFocus]);
}
