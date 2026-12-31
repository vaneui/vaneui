import type React from 'react';

export type AnyRef<T> = React.Ref<T> | undefined | null;

/** Hands the node to a ref, and returns the cleanup a ref callback may give back (React 19). */
const assignRef = <T,>(ref: AnyRef<T>, node: T | null): (() => void) | undefined => {
  if (typeof ref === 'function') {
    const cleanup = ref(node);
    return typeof cleanup === 'function' ? cleanup : undefined;
  }
  if (ref) {
    (ref as React.MutableRefObject<T | null>).current = node;
  }
  return undefined;
};

/** An element's ref. React 19 keeps it in props and React 18 on the element, and each warns on the other. */
export function getElementRef<T>(element: React.ReactElement): AnyRef<T> {
  // React 18 dev: props.ref is a warning getter — read element.ref
  let getter = Object.getOwnPropertyDescriptor(element.props, 'ref')?.get;
  let mayWarn = getter && 'isReactWarning' in getter && getter.isReactWarning;
  if (mayWarn) {
    return (element as unknown as { ref?: React.Ref<T> }).ref;
  }

  // React 19 dev: element.ref is a warning getter — read props.ref
  getter = Object.getOwnPropertyDescriptor(element, 'ref')?.get;
  mayWarn = getter && 'isReactWarning' in getter && getter.isReactWarning;
  if (mayWarn) {
    return (element.props as { ref?: React.Ref<T> }).ref;
  }

  // production: no warning getters — whichever holds the value
  return (
    (element.props as { ref?: React.Ref<T> }).ref ??
    (element as unknown as { ref?: React.Ref<T> }).ref
  );
}

/** Several refs as one, so that cloneElement does not drop the ref the app set. */
export function composeRefs<T>(...refs: AnyRef<T>[]): React.RefCallback<T> {
  return (node: T | null) => {
    const cleanups = refs.map(ref => assignRef(ref, node));
    // React 18 warns about any function a ref returns, so there is one only when an app's ref returned one
    if (!cleanups.some(Boolean)) return;
    return () => {
      refs.forEach((ref, index) => {
        const cleanup = cleanups[index];
        if (cleanup) cleanup();
        else assignRef(ref, null);
      });
    };
  };
}
