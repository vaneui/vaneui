import { useEffect, type RefObject } from 'react';
import { getActiveOverlayPortals, subscribeOverlayStack } from './overlayStack';

interface PrevState {
  hadInert: boolean;
  prevAriaHidden: string | null;
}

// Every open dialog that neutralizes a child of <body> holds it here. Dialogs open and close in
// any order (a nested one unmounts after its parent's exit, siblings close in one commit), so the
// state to restore is recorded once, by the first dialog that holds the element, and put back
// only when the last one lets go. A per-dialog snapshot would record what an earlier dialog wrote
// as the page's own state, and a later cleanup would "restore" aria-hidden after every dialog closed.
interface Hold {
  original: PrevState;
  holders: Set<object>;
}

const holds = new Map<HTMLElement, Hold>();

function acquire(el: HTMLElement, holder: object): void {
  let hold = holds.get(el);
  if (!hold) {
    hold = {
      original: { hadInert: el.hasAttribute('inert'), prevAriaHidden: el.getAttribute('aria-hidden') },
      holders: new Set(),
    };
    holds.set(el, hold);
  }
  hold.holders.add(holder);
  el.setAttribute('inert', '');
  el.setAttribute('aria-hidden', 'true');
}

function release(el: HTMLElement, holder: object): void {
  const hold = holds.get(el);
  if (!hold || !hold.holders.delete(holder) || hold.holders.size > 0) return;
  holds.delete(el);
  const { original } = hold;
  if (!original.hadInert) el.removeAttribute('inert');
  if (original.prevAriaHidden === null) el.removeAttribute('aria-hidden');
  else el.setAttribute('aria-hidden', original.prevAriaHidden);
}

// While `enabled`, neutralize the page BEHIND a modal dialog: every direct
// child of document.body that is not the dialog's own portal — nor an overlay
// portaled out of it (e.g. an in-modal menu) — gets `inert` + aria-hidden, so
// AT browse-mode and stray focus can't reach background content. The Tab focus
// trap alone only guards the first/last boundary; it does not neutralize the
// background for assistive tech.
//
// The set is reconciled REACTIVELY, not snapshotted once: a MutationObserver
// catches body children added after the dialog opens (late toasts/portals),
// and an overlay-stack subscription re-runs the pass when another overlay
// registers/unregisters — so a sibling overlay (a stacked modal, or an in-modal
// popup that registers after this effect ran) is released rather than left
// inert. Prior `inert`/`aria-hidden` values are captured and restored once no
// open dialog holds the element any more (see `holds` above).
//
// Portals VaneUI did not render (another library's popover, a toast container)
// are not in the overlay stack. Two ways keep them live:
//  - the `data-vane-overlay` attribute on the portal's own element, when that
//    element is a direct child of document.body;
//  - `useOverlayRegistration()`, which registers any element.
//
// A registered overlay that is not a child of <body> (a toast region rendered in
// place inside the app root, or a popup with `portal={false}`) stays usable, but
// the body child around it is not spared whole: the pass goes down the path to
// the overlay and neutralizes every sibling along it, so the rest of the page is
// still inert. Those containers are watched for children added later too.

/** A direct child of document.body carrying this attribute is never made inert by a Modal. */
export const OVERLAY_ATTRIBUTE = 'data-vane-overlay';

export function useInertBackground(
  enabled: boolean,
  selfRef: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;

    // the elements this dialog holds; the set itself is its token in `holds`
    const held = new Set<HTMLElement>();
    // the containers on the way down to a registered overlay, watched for added children
    let watchedPaths: Element[] = [];
    const pathObserver = new MutationObserver(() => reconcile());

    const watchPaths = (paths: Element[]): void => {
      if (paths.length === watchedPaths.length && paths.every((p, i) => p === watchedPaths[i])) return;
      pathObserver.disconnect();
      for (const path of paths) pathObserver.observe(path, { childList: true });
      watchedPaths = paths;
    };

    const reconcile = (): void => {
      const self = selfRef.current;
      const overlays = getActiveOverlayPortals();
      // the dialog's own portal, or a body child it is rendered in (portal off)
      const holdsSelf = (child: Element): boolean =>
        !!self && (child === self || child.contains(self) || self.contains(child));
      const isOverlay = (el: Element): boolean => overlays.some((o) => el === o || o.contains(el));
      const holdsOverlay = (el: Element): boolean => overlays.some((o) => el !== o && el.contains(o));

      const neutralize = new Set<HTMLElement>();
      const paths: Element[] = [];
      const visit = (parent: Element, isBody: boolean): void => {
        for (const child of Array.from(parent.children)) {
          if (!(child instanceof HTMLElement)) continue;
          if (isBody && (holdsSelf(child) || child.hasAttribute(OVERLAY_ATTRIBUTE))) continue;
          if (isOverlay(child)) continue;
          if (holdsOverlay(child)) {
            // spare the overlay, not everything around it
            paths.push(child);
            visit(child, false);
            continue;
          }
          neutralize.add(child);
        }
      };
      visit(document.body, true);

      // one that has become protected (an overlay that just registered) or left the page is let go
      for (const el of Array.from(held)) {
        if (neutralize.has(el)) continue;
        held.delete(el);
        release(el, held);
      }
      for (const el of neutralize) {
        if (held.has(el)) continue; // already neutralized
        held.add(el);
        acquire(el, held);
      }
      watchPaths(paths);
    };

    reconcile();
    const unsubscribe = subscribeOverlayStack(reconcile);
    // observe only direct-child add/remove on body; our own setAttribute calls
    // don't mutate childList, so this never feeds back into itself
    const observer = new MutationObserver(reconcile);
    observer.observe(document.body, { childList: true });
    // and the marker attribute being set or removed after the dialog opened; the filter keeps
    // this to that one attribute, so the `inert`/`aria-hidden` written above do not come back here
    const markerObserver = new MutationObserver(reconcile);
    markerObserver.observe(document.body, { attributes: true, attributeFilter: [OVERLAY_ATTRIBUTE], subtree: true });

    return () => {
      unsubscribe();
      observer.disconnect();
      markerObserver.disconnect();
      pathObserver.disconnect();
      for (const el of held) release(el, held);
      held.clear();
    };
  }, [enabled, selfRef]);
}
