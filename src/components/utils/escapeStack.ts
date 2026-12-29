import { getDescendantOverlays } from './overlayStack';

// Escape closes the topmost overlay by the tree, not by push order: a child's effect runs before its parent's.
type EscapeHandler = () => void;
interface EscapeEntry {
  handler: EscapeHandler;
  /** or how to find it: a portaled overlay joins before its element is rendered (stackingContext.ts) */
  el: HTMLElement | null | (() => HTMLElement | null);
}

const elementOf = (entry: EscapeEntry): HTMLElement | null =>
  typeof entry.el === 'function' ? entry.el() : entry.el;

const stack: EscapeEntry[] = [];
let listenerAttached = false;

// A Select's open list closes on Escape by itself. Engines without `:open` throw on it.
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
  // The key belongs to an IME (some report 229 after it ends), a widget that handled it, or a native picker.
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
  // what the key does by default stays, such as clearing a search field
  if (entry.handler === ignoreEscape) return;
  event.preventDefault();
  entry.handler();
}

/** For a layer that does not close on Escape: it stays in the stack, so the key does not reach the one beneath. */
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
