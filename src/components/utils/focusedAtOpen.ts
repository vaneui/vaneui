import { useRef, type RefObject } from 'react';

/**
 * The element that had focus during the render that turned `open` on: the overlay's opener.
 *
 * Read during render because by the time an effect runs the new content may have moved focus
 * itself (an `autoFocus` field), and a layout effect of the overlay runs after that too.
 */
export function useFocusedAtOpen(open: boolean): RefObject<Element | null> {
  const focusedRef = useRef<Element | null>(null);
  const wasOpenRef = useRef(false);
  if (open !== wasOpenRef.current) {
    if (open && typeof document !== 'undefined') focusedRef.current = document.activeElement;
    wasOpenRef.current = open;
  }
  return focusedRef;
}
