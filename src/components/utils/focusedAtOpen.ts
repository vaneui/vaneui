import { useRef, type RefObject } from 'react';

/** What had focus when `open` turned on. Read during render: an effect runs after an `autoFocus` moved it. */
export function useFocusedAtOpen(open: boolean): RefObject<Element | null> {
  const focusedRef = useRef<Element | null>(null);
  const wasOpenRef = useRef(false);
  if (open !== wasOpenRef.current) {
    if (open && typeof document !== 'undefined') focusedRef.current = document.activeElement;
    wasOpenRef.current = open;
  }
  return focusedRef;
}
