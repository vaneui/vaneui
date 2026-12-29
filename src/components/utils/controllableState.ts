import { useState, useCallback, useRef, useEffect } from 'react';

interface UseControllableStateOptions<T> {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
  /* Changes are reported another way (onClose), so a missing handler here is no mistake. */
  hasExternalHandler?: boolean;
}

// passing `value` makes the component controlled; onChange fires in both modes
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
  hasExternalHandler,
}: UseControllableStateOptions<T>): [T, (nextValue: T) => void] {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  // stable refs to avoid re-creating the setter when handlers/flags change
  const onChangeRef = useRef(onChange);
  const hasExternalHandlerRef = useRef(hasExternalHandler);
  useEffect(() => {
    onChangeRef.current = onChange;
    hasExternalHandlerRef.current = hasExternalHandler;
  });

  const setValue = useCallback(
    (nextValue: T) => {
      if (!isControlled) {
        setInternalValue(nextValue);
      } else if (
        process.env.NODE_ENV !== 'production' &&
        !onChangeRef.current &&
        !hasExternalHandlerRef.current
      ) {
        // a controlled value that nothing can change would leave a Modal open without a word, so warn as React does
        console.warn(
          'VaneUI: a controlled value changed but no onChange handler is wired, so the change is a no-op. ' +
          'Provide the handler (e.g. onClose / onOpenChange / onChange), or omit `open`/`value` for uncontrolled mode.'
        );
      }
      onChangeRef.current?.(nextValue);
    },
    [isControlled]
  );

  return [currentValue, setValue];
}
