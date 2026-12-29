import { useEffect, type RefObject } from 'react';
import { getActiveOverlayPortals, subscribeOverlayStack } from './overlayStack';

interface PrevState {
  hadInert: boolean;
  prevAriaHidden: string | null;
}

// Dialogs close in any order, so the first one records the state of an element and the last one restores it.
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

// Makes the page behind an open dialog inert, but for the overlays that belong to it or were registered.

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
    // direct children only; our own setAttribute calls do not change childList
    const observer = new MutationObserver(reconcile);
    observer.observe(document.body, { childList: true });
    // only the marker attribute, so that the `inert` and `aria-hidden` set above do not come back here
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
