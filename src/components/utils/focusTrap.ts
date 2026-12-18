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

// Whether an element is rendered: it has an offset parent, or it is fixed to the screen (a fixed
// element never has one) and has a box.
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
export function getTabStops(container: HTMLElement): HTMLElement[] {
  const elements = getFocusableElements(container).filter((el) => tabIndexOf(el) >= 0);
  return elements.filter((el) => {
    const group = radioGroupOf(el, elements);
    if (!group) return true;
    return el === (group.find((r) => r.checked) ?? group[0]);
  });
}

// ── Popups in the Tab order ──────────────────────────────────────────────────
// A popup's content is rendered at the end of <body> (a portal), but it belongs after the element
// that opened it: Tab from that element goes into the popup, Tab from the popup's last control goes
// on to the control after that element, and Shift+Tab walks the same way back. A browser that
// supports `showPopover({ source })` does this by itself (topLayer.ts); the Tab order below is the
// same, and serves the focus trap of a dialog (whose popups sit outside it) and the engines without
// that option.

/** Whether `a` comes after `b` in the document and is not inside it. */
function follows(a: Element, b: Element): boolean {
  return !b.contains(a) && !!(b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * The places Tab stops on in `container`, in the order Tab visits them, with the content of each
 * open popup right after the element it was opened from (and a popup opened from inside a popup
 * right after its own opener there). Popups opened from outside `container` are left out.
 */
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

/**
 * Tab and Shift+Tab with an open popup: when the next stop of the popup Tab order differs from the
 * next element in the document, focus goes there instead. Runs on the window after every other
 * handler (a dialog's trap, a menu's own Tab handling), so it only acts on a Tab nothing else has
 * taken. It runs in every engine, also where the popup was shown with its anchor as the source:
 * Chromium then walks the same order by itself, but Firefox puts the content after the anchor and,
 * from its last control, wraps back to its first instead of going on past the anchor.
 */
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

/**
 * The stop Tab (Shift+Tab with `backwards`) reaches from `from` once the elements `leaving` picks
 * are gone (a menu that closes on that Tab): in the innermost dialog whose Tab order holds `from`,
 * wrapping at its ends as its trap does, else in the page, where there is none past either end
 * (the browser moves on to its own controls).
 */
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
  activeTraps.push(container);

  requestAnimationFrame(() => {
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
