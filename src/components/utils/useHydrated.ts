import { useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from './isomorphicLayoutEffect';

/**
 * False on the server and on the first render, which may be the hydrating one, and true from then on.
 * @param needed whether the first render has content that waits for it; without any it is not rendered again
 */
export function useHydrated(needed: boolean): boolean {
  const committed = useRef(false);
  const [, renderAgain] = useState(false);
  useIsomorphicLayoutEffect(() => {
    committed.current = true;
  }, []);
  useEffect(() => {
    if (needed) renderAgain(true);
  }, []);
  return committed.current;
}
