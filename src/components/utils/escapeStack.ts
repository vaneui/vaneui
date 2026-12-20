import { getDescendantOverlays } from './overlayStack';

// Escape closes the TOPMOST overlay. "Topmost" follows the overlay tree, not the
// push order: React runs child effects before parent effects, so a popup opened
// inside a modal pushes its handler BEFORE the modal's — firing by push order
// alone would close the modal instead of the inner popup. We instead fire the
// most-recently-registered handler whose overlay has no open descendant overlay
// that also has a handler.
type EscapeHandler = () => void;
interface EscapeEntry {
  handler: EscapeHandler;
  /** the layer's element, or how to find it: a portaled Overlay or Modal joins in the render that
   *  asks it to open, before its element is rendered (stackingContext.ts) */
  el: HTMLElement | null | (() => HTMLElement | null);
}

const elementOf = (entry: EscapeEntry): HTMLElement | null =>
  typeof entry.el === 'function' ? entry.el() : entry.el;

const stack: EscapeEntry[] = [];
let listenerAttached = false;

// The open picker of a native control (a Select's list) closes on Escape by itself, after the key
// has gone through the page, so the layer around the field must leave that key alone; the next one
// closes the layer. Engines that do not know `:open` throw on it, and the key goes to the layer.
function closesOpenPicker(event: KeyboardEvent): boolean {
  const origin = typeof event.composedPath === 'function' ? event.composedPath()[0] : event.target;
  if (!(origin instanceof Element)) return false;
  const control = origin.closest('select, input');
  if (!control) return false;
  try {
    return control.matches(':open');
  } catch {
    return false;
  }
}

function handleKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || stack.length === 0) return;
  // The key belongs to something else: an IME composition it cancels (some engines report the
  // key as Escape with keyCode 229 just after the composition ends), a widget inside the layer
  // that already handled it, such as a combobox closing its list, or a native picker it closes.
  if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
  if (closesOpenPicker(event)) return;

  const activeEls = new Set(stack.map(elementOf).filter((el): el is HTMLElement => el != null));
  const hasActiveDescendant = (el: HTMLElement | null) =>
    el ? getDescendantOverlays(el).some((d) => activeEls.has(d)) : false;

  let chosen: EscapeEntry | undefined;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (!hasActiveDescendant(elementOf(stack[i]))) {
      chosen = stack[i];
      break;
    }
  }
  const entry = chosen ?? stack[stack.length - 1];
  // a layer that does not close on Escape only keeps it from the layers beneath; what the key
  // does by default (clearing a search field in the dialog) is left alone
  if (entry.handler === ignoreEscape) return;
  event.preventDefault();
  entry.handler();
}

/**
 * The handler of a layer that does not close on Escape (a Modal with closeOnEscape off, an
 * Overlay without onClose). It still joins the stack: while it is the topmost layer, Escape stops
 * there instead of closing the layer beneath it.
 */
export const ignoreEscape: EscapeHandler = () => {};

export function pushEscapeHandler(
  handler: EscapeHandler,
  el: HTMLElement | null | (() => HTMLElement | null) = null,
): () => void {
  if (!listenerAttached && typeof document !== 'undefined') {
    document.addEventListener('keydown', handleKeyDown);
    listenerAttached = true;
  }
  // an entry of its own, so two layers that share a handler (ignoreEscape) are removed one at a time
  const entry: EscapeEntry = { handler, el };
  stack.push(entry);
  return () => {
    const idx = stack.indexOf(entry);
    if (idx !== -1) stack.splice(idx, 1);
  };
}

// test cleanup
export function resetEscapeStack() {
  stack.length = 0;
  if (listenerAttached && typeof document !== 'undefined') {
    document.removeEventListener('keydown', handleKeyDown);
    listenerAttached = false;
  }
}
