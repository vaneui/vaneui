// Central registry of currently-open overlays (Popup / Menu / Modal / Overlay)
// and their parent → child relationships. Several overlay behaviors break
// without a shared view of the open set because each overlay portals its
// content to document.body as a sibling, so DOM ancestry alone can't tell that
// a child popup "belongs to" the popup that opened it:
//
//  - close-on-click-outside: a click inside a portaled child popup must NOT
//    count as "outside" its parent (otherwise interacting with a submenu
//    closes the menu).
//  - background inert: a Modal must inert the page behind it, but NOT the
//    overlays portaled to body that belong to it (e.g. an in-modal menu).
//  - focus traversal: a Modal's focus trap needs to see focusables in the
//    overlays portaled out of it.
//
// The registry is module-global (one document = one overlay tree), mirroring
// escapeStack / scrollLock.

export interface OverlayStackEntry {
  /** The overlay's outermost rendered element (its portal root). */
  el: HTMLElement;
  /** The parent overlay's element, if this overlay was opened from inside another. */
  parent: HTMLElement | null;
  /**
   * The element inside `el` that holds the overlay's own content, when that is not `el` itself:
   * a Modal registers its backdrop, and the dialog is the backdrop's child.
   */
  content: HTMLElement | null;
}

const entries: OverlayStackEntry[] = [];
const listeners = new Set<() => void>();

/**
 * Subscribe to register/unregister changes. Used by the background-inert pass
 * so an open dialog re-reconciles when a sibling overlay (e.g. a stacked modal
 * or an in-modal popup) opens or closes, and is never left inert.
 * Returns an unsubscribe function.
 */
export function subscribeOverlayStack(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyOverlayStackChange(): void {
  for (const listener of listeners) listener();
}

/**
 * Register an open overlay. Returns an unregister function.
 * `parent` is the element of the overlay this one was opened from (or null for
 * a top-level overlay) — typically resolved via {@link findOverlayContaining}
 * on the new overlay's anchor/trigger. `content` is the element inside `el` that
 * holds the overlay's content when it is not `el` itself (a dialog in its backdrop).
 */
export function registerOverlay(
  el: HTMLElement,
  parent: HTMLElement | null = null,
  content: HTMLElement | null = null
): () => void {
  entries.push({ el, parent, content });
  notifyOverlayStackChange();
  return () => unregisterOverlay(el);
}

export function unregisterOverlay(el: HTMLElement): void {
  const idx = entries.findIndex((e) => e.el === el);
  if (idx !== -1) {
    entries.splice(idx, 1);
    notifyOverlayStackChange();
  }
}

/** Every currently-open overlay root element. Used to exclude them from background inert. */
export function getActiveOverlayPortals(): HTMLElement[] {
  return entries.map((e) => e.el);
}

/**
 * The innermost registered overlay whose element contains `node`, or null.
 * Used to resolve a new overlay's parent from its anchor/trigger element.
 */
export function findOverlayContaining(node: Node | null): HTMLElement | null {
  if (!node) return null;
  let best: HTMLElement | null = null;
  for (const entry of entries) {
    if (entry.el.contains(node)) {
      // pick the deepest match (an ancestor overlay contains the inner one)
      if (!best || best.contains(entry.el)) best = entry.el;
    }
  }
  return best;
}

/**
 * True if `target` is inside `rootEl` OR inside any overlay that descends from
 * `rootEl` through the registered parent chain. This is the "family" test for
 * close-on-click-outside: a click in a child/grandchild popup is inside the
 * family of its ancestor, even though the DOM portals make them body siblings.
 */
export function isInOverlayFamily(target: Node, rootEl: HTMLElement): boolean {
  if (rootEl.contains(target)) return true;
  for (const entry of entries) {
    if (!entry.el.contains(target)) continue;
    // walk this overlay's parent chain looking for rootEl
    let parent = entry.parent;
    const seen = new Set<HTMLElement>();
    while (parent) {
      if (parent === rootEl) return true;
      if (seen.has(parent)) break;
      seen.add(parent);
      const parentEntry = entries.find((e) => e.el === parent);
      parent = parentEntry ? parentEntry.parent : null;
    }
  }
  return false;
}

/** All focusable-relevant descendant overlay roots of `rootEl` (direct + transitive children). */
export function getDescendantOverlays(rootEl: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const entry of entries) {
    if (entry.el === rootEl) continue;
    let parent = entry.parent;
    const seen = new Set<HTMLElement>();
    while (parent) {
      if (parent === rootEl) {
        out.push(entry.el);
        break;
      }
      if (seen.has(parent)) break;
      seen.add(parent);
      const parentEntry = entries.find((e) => e.el === parent);
      parent = parentEntry ? parentEntry.parent : null;
    }
  }
  return out;
}

// ── Outside presses ──────────────────────────────────────────────────────────
// A popup closes on the press (mousedown) outside it; the click that follows lands on what is
// beneath, often the backdrop of the Modal the popup was opened in. The popup records the press
// that dismissed it, so that backdrop can ignore the click: one click outside closes one layer,
// as Escape does.
const outsidePressDismissals = new WeakMap<Event, HTMLElement[]>();

/** Record that `event` (a native mousedown outside `el`) closed the overlay `el`. */
export function recordOutsidePressDismissal(event: Event, el: HTMLElement): void {
  const dismissed = outsidePressDismissals.get(event);
  if (dismissed) dismissed.push(el);
  else outsidePressDismissals.set(event, [el]);
}

/** The overlays that `event` (a native mousedown) closed because it was outside them. */
export function getOutsidePressDismissals(event: Event): HTMLElement[] {
  return outsidePressDismissals.get(event) ?? [];
}

// ── Openers ──────────────────────────────────────────────────────────────────
// The element each overlay was opened from: a popup's anchor, or the element
// that had focus when a dialog trapped it. Unlike the open set above, this is
// kept for as long as the overlay's element exists, because returning focus
// needs it while the overlay is closing or already closed: a menu item that
// opened a dialog is gone when the dialog closes, and the menu's own trigger
// is the element to go back to.
const openers = new WeakMap<HTMLElement, () => HTMLElement | null>();

/** Record how to find the element `el` (an overlay's root, or a dialog) was opened from. */
export function setOverlayOpener(el: HTMLElement, getOpener: () => HTMLElement | null): void {
  openers.set(el, getOpener);
}

export function hasOverlayOpener(el: HTMLElement): boolean {
  return openers.has(el);
}

function findKnownOverlay(node: Node | null): HTMLElement | null {
  for (let current: Node | null = node; current; current = current.parentNode) {
    if (current instanceof HTMLElement && openers.has(current)) return current;
  }
  return null;
}

/** The element the overlay `el` itself was opened from (a popup's anchor), or null. */
export function getOverlayOpener(el: HTMLElement): HTMLElement | null {
  return openers.get(el)?.() ?? null;
}

/**
 * The open overlays that were opened from an element in the page (popups, menus and tooltips, not
 * a Modal), each with that element, in the order they opened. Their content follows the element
 * in the Tab order.
 */
export function getOpenAnchoredOverlays(): { el: HTMLElement; anchor: HTMLElement }[] {
  const out: { el: HTMLElement; anchor: HTMLElement }[] = [];
  for (const entry of entries) {
    const anchor = getOverlayOpener(entry.el);
    if (anchor && anchor.isConnected && entry.el.isConnected) out.push({ el: entry.el, anchor });
  }
  return out;
}

/** The opener of the nearest overlay that is or contains `node`, or null. */
export function findOverlayOpener(node: Node | null): HTMLElement | null {
  const overlay = findKnownOverlay(node);
  return overlay ? openers.get(overlay)?.() ?? null : null;
}

/**
 * True when `node` sits in an overlay that is not open right now: one that is
 * closing (still mounted for its exit) or kept mounted while closed. Focus
 * sent there would be lost when the overlay unmounts, or never land at all.
 */
export function isInClosedOverlay(node: Node): boolean {
  const overlay = findKnownOverlay(node);
  if (!overlay) return false;
  // A popup registers its own element. A Modal registers its backdrop and names the dialog, the
  // element known here, as its content. Any other registered ancestor (an Overlay around a popup
  // rendered in place, say) says nothing about whether this overlay is open.
  return !entries.some((entry) => entry.el === overlay || entry.content === overlay);
}

/** test cleanup */
export function resetOverlayStack(): void {
  entries.length = 0;
}
