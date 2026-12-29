import type React from 'react';

type AnyRef<T> = React.Ref<T> | undefined | null;

const assignRef = <T,>(ref: AnyRef<T>, node: T | null): void => {
  if (typeof ref === 'function') {
    ref(node);
  } else if (ref) {
    (ref as React.MutableRefObject<T | null>).current = node;
  }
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
    for (const ref of refs) {
      assignRef(ref, node);
    }
  };
}
