import { useEffect, useRef, RefObject } from 'react';
import { findOverlayOpener, hasOverlayOpener, isInClosedOverlay, setOverlayOpener } from './overlayStack';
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

// The parent in the rendered (flat) tree: a slotted element's slot, else its parent, else the host
// of the shadow root it is in.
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

// Matched by the selector but still not focusable: inside an inert subtree (a `skeleton`
// placeholder among them), disabled by a fieldset, or inside a closed <details> other than in
// its summary.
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

// Focusable candidates in the order Tab visits them: the content of an open shadow root takes the
// place of its host's children, and a slot the place of the elements assigned to it.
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

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const elements: HTMLElement[] = [];
  collectFocusable(Array.from((container.shadowRoot ?? container).children), elements);
  return elements.filter(
    (el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && !isBlocked(el)
  );
}

// The focused element itself, inside the open shadow roots that the document only reports as their host.
function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

// The tab index Tab follows: an element the selector matched without a tabindex attribute is a stop
// (an editing host or a <summary> may report -1 for it).
const tabIndexOf = (el: HTMLElement): number => (el.hasAttribute('tabindex') ? el.tabIndex : 0);

// A named radio belongs to the group of radios with the same name in the same form.
function radioGroupOf(el: Element, candidates: HTMLElement[]): HTMLInputElement[] | null {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return null;
  return candidates.filter(
    (other): other is HTMLInputElement =>
      other instanceof HTMLInputElement && other.type === 'radio' && other.name === el.name && other.form === el.form
  );
}

// The elements Tab stops on, in order. An element with a negative tabIndex is focusable but
// skipped by Tab. In a radio group only one radio is a stop: the checked one, or the first when
// none is checked. Taking every radio would make an unchecked radio the dialog's last stop, one
// Tab never lands on, and Tab from the group's real stop would leave the dialog.
function getTabStops(container: HTMLElement): HTMLElement[] {
  const elements = getFocusableElements(container).filter((el) => tabIndexOf(el) >= 0);
  return elements.filter((el) => {
    const group = radioGroupOf(el, elements);
    if (!group) return true;
    return el === (group.find((r) => r.checked) ?? group[0]);
  });
}

// Whether focus on `active` is focus on the stop `stop`: any radio of a group stands for the
// group's stop (Shift+Tab enters a group with none checked on its last radio).
function isAtStop(active: Element | null, stop: HTMLElement, container: HTMLElement): boolean {
  if (active === stop) return true;
  if (!active || !containsFlat(container, active)) return false;
  const group = radioGroupOf(stop, getFocusableElements(container));
  return !!group && group.includes(active as HTMLInputElement);
}

/**
 * Focus the first or the last place Tab stops on in `container`, else the container itself. A focus
 * guard calls it: an invisible stop just outside the dialog that focus reaches only when it left the
 * dialog where the keydown handler cannot see the Tab key (from inside an iframe).
 */
export function focusEdgeStop(container: HTMLElement, edge: 'first' | 'last'): void {
  const stops = getTabStops(container);
  const target = edge === 'first' ? stops[0] : stops[stops.length - 1];
  if (target) {
    target.focus();
  } else {
    container.setAttribute('tabindex', '-1');
    container.focus();
  }
}

export interface FocusTrapOptions {
  returnFocus?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
  /**
   * The content is a placeholder (`skeleton`): it takes no focus yet. When this turns off, the
   * initial focus runs again unless the user has moved focus since.
   */
  contentPending?: boolean;
}

// Where a trap's initial focus landed, so a later pass can tell whether the user has moved it since.
const initialLandings = new WeakMap<HTMLElement, Element | null>();

// The initial focus: the initialFocus target, else the first focusable element, else the
// container itself. A target that cannot take focus (inert while the content is a placeholder,
// or hidden) gives way to the next choice.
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
  if (elements.length > 0) {
    elements[0].focus();
  } else {
    // fallback: make container itself focusable
    container.setAttribute('tabindex', '-1');
    container.focus();
  }
  initialLandings.set(container, deepActiveElement());
}

/**
 * Run a trap's initial focus again, for content that could not take it when the trap opened (a
 * placeholder that has just loaded). Focus the user has moved since is left where it is.
 */
export function refocusInitial(container: HTMLElement, initialFocus?: RefObject<HTMLElement | null>): void {
  const active = deepActiveElement();
  const idle = !active || active === container || !containsFlat(container, active)
    || active === initialLandings.get(container);
  if (idle) focusInitial(container, initialFocus);
}

// Where focus may go when a trap is released: the element that had focus when the trap was set
// up, then stand-ins for it. A menu item that opens a dialog is gone when the dialog closes
// (its menu has closed), so the menu's trigger stands in for it, then that menu's own opener,
// and so on outward. Resolved when the trap is set up, while those overlays are still in the DOM.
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
  // Nothing left to return to (the opener is gone, or the dialog was opened without one).
  // Focus stays where the browser leaves it: sending it to some other element, such as the
  // first focusable one on the page, scrolls there and loses the user's place.
}

export function createFocusTrap(
  container: HTMLElement,
  triggerElement: Element | null,
  options?: FocusTrapOptions
): () => void {
  const { returnFocus = true, initialFocus } = options || {};
  const returnTargets = getReturnTargets(triggerElement);

  requestAnimationFrame(() => {
    // Content that placed focus itself (an autoFocus field) keeps it; an explicit initialFocus wins.
    if (!initialFocus?.current && containsFlat(container, deepActiveElement())) {
      initialLandings.set(container, deepActiveElement());
      return;
    }
    focusInitial(container, initialFocus);
  });

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;

    const elements = getTabStops(container);
    // a dialog with no focusable content still traps Tab on itself rather than
    // leaking focus to the background
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }

    const first = elements[0];
    const last = elements[elements.length - 1];
    // inside an open shadow root the document only reports the host
    const active = deepActiveElement();

    // when the container itself holds focus (the no-initial-target fallback),
    // Tab wraps to the first focusable and Shift-Tab to the last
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
    document.removeEventListener('keydown', handleKeyDown);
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
      // let a dialog opened from inside this one find its way back out; a popup that already
      // recorded its anchor keeps it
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
