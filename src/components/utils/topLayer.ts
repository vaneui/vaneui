import { getActiveOverlayPortals, getOverlayOpener, subscribeOverlayStack } from './overlayStack';
import { OVERLAY_ATTRIBUTE } from './inertBackground';

// Open floating elements (Modal, Overlay, Popup and the Menu and Tooltip built on it) go into the
// browser's top layer as manual popovers, so no element of the page covers or clips them: not a
// sticky header with a higher z-index, not an ancestor with `overflow: hidden`, a `transform` or
// `contain` (a popup rendered in place, `portal={false}`; an Overlay rendered in place that is not
// fixed stays out, see Overlay.tsx). A manual popover keeps every behaviour
// in script: no light dismiss, no Escape, no focus move. Browsers without the popover API keep the
// z-index the stacking context gives each element.
//
// The top layer paints in the order elements entered it, so `syncTopLayer` gets the open
// elements in stacking order (bottom to top) and re-enters any that are out of order. Elements
// stay in the top layer while they close (an exit animation), and leave it when they are removed
// from the document.
//
// Everything outside the top layer paints under it, whatever its z-index. The overlays of other
// libraries that the page marks (`data-vane-overlay`) or registers (`useOverlayRegistration`), a
// toast region for one, are meant to stay usable over an open Modal, so while a VaneUI element is
// in the top layer they go there too, above it: the nearest element at or around each one that is
// `position: fixed` (the box that places it), else the element itself. They leave again once no
// VaneUI element is open.

/** Set on every element this module puts in the top layer; the stylesheet resets the popover box for it. */
const MARKER = 'data-vane-top-layer';

// elements shown here, bottom to top
let shown: HTMLElement[] = [];
// other libraries' elements lifted above VaneUI's (popover attribute added here)
let lifted = new Set<HTMLElement>();
// the last stacking order, kept to lift registered overlays that appear while it is open
let lastOrdered: HTMLElement[] = [];
let unsubscribe: (() => void) | null = null;

function canUseTopLayer(el: HTMLElement): boolean {
  return typeof el.showPopover === 'function' && typeof el.hidePopover === 'function';
}

function isShown(el: HTMLElement): boolean {
  try {
    return el.matches(':popover-open');
  } catch {
    return false;
  }
}

let sourceSupport: boolean | undefined;

/**
 * Whether `showPopover({ source })` is supported: the browser then puts the popover's content
 * right after the source in the Tab order. An engine converts the options before it checks the
 * element, so a getter on them tells, on an element that is never shown.
 */
export function supportsPopoverSource(): boolean {
  if (sourceSupport === undefined) {
    sourceSupport = false;
    if (typeof document !== 'undefined') {
      const probe = document.createElement('div');
      if (typeof probe.showPopover === 'function') {
        try {
          (probe.showPopover as (options: object) => void)({
            get source() {
              sourceSupport = true;
              return undefined;
            },
          });
        } catch {
          // not a popover: the probe is never shown
        }
      }
    }
  }
  return sourceSupport;
}

// the elements shown with a source the browser orders them by
const ordered = new WeakSet<HTMLElement>();

/** Whether the browser itself puts the content of `el` after the element it was opened from in the Tab order. */
export function isTabOrderedByBrowser(el: HTMLElement): boolean {
  return ordered.has(el) && isShown(el);
}

function show(el: HTMLElement): boolean {
  try {
    // set here rather than rendered: the attribute hides an element until it is shown, which
    // would hide server-rendered markup until hydration
    if (el.getAttribute('popover') !== 'manual') el.setAttribute('popover', 'manual');
    el.setAttribute(MARKER, '');
    if (isShown(el)) el.hidePopover();
    // A popup names its anchor as the popover's source, so the browser puts the popup's content
    // right after the anchor in the Tab order (the popup is the last child of <body>): Tab from the
    // anchor goes into it, and Tab from its last control on to the control after the anchor.
    // Engines without the option get the same order from focusTrap.ts (handlePopupTabOrder).
    const source = getOverlayOpener(el);
    if (source && source.isConnected && supportsPopoverSource()) {
      (el.showPopover as (options: { source: HTMLElement }) => void)({ source });
      ordered.add(el);
    } else {
      el.showPopover();
      ordered.delete(el);
    }
    return true;
  } catch {
    // not connected, or inside a document that cannot show it
    return false;
  }
}

function lower(el: HTMLElement): void {
  try {
    if (isShown(el)) el.hidePopover();
  } catch {
    // already gone
  }
  el.removeAttribute('popover');
  el.removeAttribute(MARKER);
}

/** The box that places a marked or registered overlay: the nearest fixed element at or around it. */
function liftTarget(el: HTMLElement): HTMLElement {
  for (let node: HTMLElement | null = el; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).position === 'fixed') return node;
  }
  return el;
}

/** Other libraries' overlays the page marked or registered, as the elements to lift. */
function foreignOverlays(vane: HTMLElement[]): HTMLElement[] {
  if (typeof document === 'undefined' || !document.body) return [];
  const related = (el: HTMLElement) => vane.some((v) => v === el || v.contains(el) || el.contains(v));
  const candidates = [
    ...Array.from(document.body.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute(OVERLAY_ATTRIBUTE)
    ),
    ...getActiveOverlayPortals(),
  ];
  const targets: HTMLElement[] = [];
  for (const candidate of candidates) {
    if (!candidate.isConnected || related(candidate)) continue;
    const target = liftTarget(candidate);
    // a popover of the library's own: showing it again could close it through its own handlers
    if (target.hasAttribute('popover') && !lifted.has(target)) continue;
    if (related(target) || targets.includes(target)) continue;
    targets.push(target);
  }
  return targets;
}

/**
 * Put the open floating elements into the top layer in the order given (bottom to top), with the
 * page's marked and registered overlays above them. An element already there keeps its place when
 * the order agrees; from the first one out of order, each is taken out and shown again, which puts
 * it on top.
 */
export function syncTopLayer(ordered: HTMLElement[]): void {
  lastOrdered = ordered;
  const vane = ordered.filter((el) => el.isConnected && canUseTopLayer(el));
  const foreign = vane.length ? foreignOverlays(vane).filter(canUseTopLayer) : [];

  for (const el of lifted) {
    if (!foreign.includes(el)) lower(el);
  }
  lifted = new Set(foreign);

  if (vane.length && !unsubscribe) {
    unsubscribe = subscribeOverlayStack(() => syncTopLayer(lastOrdered));
  } else if (!vane.length && unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }

  const wanted = [...vane, ...foreign];
  shown = shown.filter((el) => el.isConnected && isShown(el));
  const current = shown.filter((el) => wanted.includes(el));
  let i = 0;
  while (i < wanted.length && current[i] === wanted[i]) i++;
  for (const el of wanted.slice(i)) {
    if (show(el)) shown = shown.filter((x) => x !== el).concat(el);
  }
}

/** test cleanup */
export function resetTopLayer(): void {
  for (const el of lifted) lower(el);
  lifted = new Set();
  shown = [];
  lastOrdered = [];
  unsubscribe?.();
  unsubscribe = null;
}
