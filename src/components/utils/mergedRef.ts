import { useMemo } from 'react';
import type React from 'react';
import { composeRefs, type AnyRef } from './composeRefs';

/** The app's ref and ours as one that stays the same between renders, or React would attach both again each time. */
export function useMergedRef<T extends HTMLElement>(
  forwardedRef: AnyRef<T>,
  internalRef: AnyRef<T>
): React.RefCallback<T> {
  return useMemo(() => composeRefs(internalRef, forwardedRef), [forwardedRef, internalRef]);
}
