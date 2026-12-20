import { useRef, useState, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';
import { syncTopLayer, resetTopLayer } from './topLayer';

export type ZLayer = 'overlay' | 'modal' | 'popup';

// fallbacks for SSR/JSDOM where CSS custom props aren't available
const LAYER_DEFAULTS: Record<ZLayer, number> = {
  overlay: 200,
  modal: 200,
  popup: 300,
};

function getLayerBaseZ(layer: ZLayer): number {
  if (typeof document !== 'undefined') {
    const value = getComputedStyle(document.documentElement).getPropertyValue(`--z-${layer}`).trim();
    if (value) {
      const parsed = parseInt(value, 10);
      if (!isNaN(parsed)) return parsed;
    }
  }
  return LAYER_DEFAULTS[layer];
}

// Every currently-open overlay. `baseZ` is the open-order value (max + 1, keeping
// the newest overlay on top — see below); `z` is that value after a corrective
// pass that lifts a NESTED overlay above the ancestor it is opened from. React
// runs child effects before parent effects, so a popup rendered inside a modal
// registers FIRST and would otherwise sit UNDER the modal's own backdrop; the
// pass (re-run reactively whenever the set changes) repairs that regardless of
// effect order. Closed entries are removed rather than reused so a new element
// still takes max + 1.
//
// The open order is the order elements are asked to open, which for elements asked in one
// update (one click, the first client commit) is their order in the markup. A portaled Overlay or
// Modal is rendered open one render after it is asked to (it first reads the region it is rendered
// in, portalContext.ts): it takes its place in the render that asks, and its element joins the top
// layer at that place once it is rendered open. Taking it a render later put it above a Popup
// opened with it.
interface StackEntry {
  id: number;
  /** null until the element is rendered open: its place is kept, and it joins the top layer then */
  el: HTMLElement | null;
  getParent: () => HTMLElement | null;
  baseZ: number;
  z: number;
  /** false for an element laid out by its container (an in-place Overlay that is not fixed) */
  topLayer: boolean;
}
let entries: StackEntry[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function recompute(): void {
  for (const e of entries) e.z = e.baseZ;
  // Fixpoint: a nested overlay must sit above the entry whose element contains
  // its resolved parent (its opener). Bounded by the entry count.
  let changed = true;
  let guard = 0;
  while (changed && guard++ <= entries.length + 1) {
    changed = false;
    for (const e of entries) {
      const parentEl = e.getParent();
      if (!parentEl) continue;
      const p = entries.find((x) => x.el && (x.el === parentEl || x.el.contains(parentEl)));
      if (p && p.id !== e.id && e.z <= p.z) {
        e.z = p.z + 1;
        changed = true;
      }
    }
  }
  // the top layer paints in the order elements entered it: give it the same order as the z-index
  syncTopLayer(
    [...entries]
      .sort((a, b) => a.z - b.z || a.id - b.id)
      .filter((e) => e.topLayer)
      .map((e) => e.el)
      .filter((el): el is HTMLElement => !!el),
  );
}

// test cleanup
export function resetStackCount() {
  entries = [];
  nextId = 1;
  resetTopLayer();
}

export function useStackingContext(
  // asked to open: the element takes its place in the stacking order in this render
  open: boolean,
  layer: ZLayer = 'overlay',
  elRef?: RefObject<HTMLElement | null>,
  getParent: () => HTMLElement | null = () => null,
  // read once when the element joins: whether it goes to the top layer or keeps its z-index in place
  inTopLayer: () => boolean = () => true,
  // rendered open: the element joins the top layer at its place. A portaled Overlay or Modal is
  // asked to open one render before it is rendered open; everything else is both in one render.
  shown: boolean = open,
): number {
  const [zIndex, setZIndex] = useState(LAYER_DEFAULTS[layer]);
  const openedRef = useRef(false);
  const idRef = useRef<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      // Back to the base value once the element closes (it stays mounted while it animates out).
      // An element that has never been open shows nothing, so it skips the read: getComputedStyle
      // in a layout effect makes the browser recalculate styles in the middle of the commit, and
      // every closed Modal, Popup and Overlay on a page would pay for it when it mounts.
      if (openedRef.current) setZIndex(getLayerBaseZ(layer));
      return;
    }
    openedRef.current = true;

    const currentMax = entries.length ? Math.max(...entries.map((e) => e.z)) : 0;
    const baseZ = Math.max(getLayerBaseZ(layer) + 1, currentMax + 1);
    const id = nextId++;
    idRef.current = id;
    const el = shown ? elRef?.current ?? null : null;
    entries.push({ id, el, getParent, baseZ, z: baseZ, topLayer: el ? inTopLayer() : true });
    recompute();

    const update = () => {
      const me = entries.find((e) => e.id === id);
      if (me) setZIndex(me.z);
    };
    listeners.add(update);
    update();
    notify();

    return () => {
      idRef.current = null;
      listeners.delete(update);
      entries = entries.filter((e) => e.id !== id);
      recompute();
      notify();
    };
    // getParent/elRef/inTopLayer read stable refs inside the effect; re-run only on open/layer.
  }, [open, layer]);

  // an element asked to open earlier joins the top layer at its place once it is rendered open
  useIsomorphicLayoutEffect(() => {
    const me = entries.find((e) => e.id === idRef.current);
    if (!me || !shown || me.el) return;
    const el = elRef?.current ?? null;
    if (!el) return;
    me.el = el;
    me.topLayer = inTopLayer();
    recompute();
    notify();
  }, [open, layer, shown]);

  return zIndex;
}
