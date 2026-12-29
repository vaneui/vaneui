import { useCallback, useEffect, useRef } from 'react';
import { registerOverlay } from './overlayStack';

/** Give it the overlay's element, or `null` once it is gone. */
export type OverlayRegistrationRef = (element: HTMLElement | null) => void;

/** A ref for another library's overlay: an open `Modal` leaves it usable, and it is lifted above VaneUI overlays. */
export function useOverlayRegistration(): OverlayRegistrationRef {
  const elementRef = useRef<HTMLElement | null>(null);
  const unregisterRef = useRef<(() => void) | null>(null);

  // The ref may have been called by hand and never with null. Mounting again covers Strict Mode.
  useEffect(() => {
    if (elementRef.current && !unregisterRef.current) {
      unregisterRef.current = registerOverlay(elementRef.current);
    }
    return () => {
      unregisterRef.current?.();
      unregisterRef.current = null;
    };
  }, []);

  return useCallback((element: HTMLElement | null) => {
    elementRef.current = element;
    unregisterRef.current?.();
    unregisterRef.current = element ? registerOverlay(element) : null;
  }, []);
}
