// The open overlays and who opened whom: portals make them siblings in <body>, so the DOM cannot tell.

export interface OverlayStackEntry {
  /** The overlay's outermost rendered element (its portal root). */
  el: HTMLElement;
  /** The parent overlay's element, if this overlay was opened from inside another. */
  parent: HTMLElement | null;
  /** The element with the content, when it is not `el` itself: a Modal registers its backdrop. */
  content: HTMLElement | null;
}

const entries: OverlayStackEntry[] = [];
const listeners = new Set<() => void>();

/** Called when an overlay opens or closes, so that a dialog can update what is inert. Returns the unsubscribe. */
export function subscribeOverlayStack(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyOverlayStackChange(): void {
  for (const listener of listeners) listener();
}

/** Registers an open overlay and returns the unregister. `parent` is the overlay it was opened from. */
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

/** The innermost overlay that contains `node`, or null. */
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

/** Whether `target` is in `rootEl` or in an overlay opened from it, so that a click there is not outside. */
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

// The press outside that closed a popup, so that a Modal's backdrop ignores its click: one click, one layer.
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

// What each overlay was opened from. Kept after it closes, since that is when focus goes back.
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

/** The open overlays with an anchor, in the order they opened. In the Tab order each follows its anchor. */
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

/** Whether `node` is in an overlay that is closing or closed, where focus would be lost. */
export function isInClosedOverlay(node: Node): boolean {
  const overlay = findKnownOverlay(node);
  if (!overlay) return false;
  // a Modal registers its backdrop, with the dialog as its content; other registered ancestors say nothing
  return !entries.some((entry) => entry.el === overlay || entry.content === overlay);
}

/** test cleanup */
export function resetOverlayStack(): void {
  entries.length = 0;
}
