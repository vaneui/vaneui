import { useEffect, useLayoutEffect } from 'react';

// useLayoutEffect warns when rendered on the server, where effects never run anyway.
export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;
