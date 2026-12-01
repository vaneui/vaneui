import { forwardRef, useEffect } from 'react';
import type { ModalBodyProps } from "./ModalBodyProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useModalContext } from './ModalContext';
import { markModalPart } from './modalParts';
import { defaultModalBodyTheme } from './defaultModalBodyTheme';

export const ModalBody = forwardRef<HTMLDivElement, ModalBodyProps>(
  function ModalBody(props, ref) {
    const theme = useTheme();
    const ctx = useModalContext();

    useEffect(() => {
      ctx?.setBodyMounted(true);
      return () => { ctx?.setBodyMounted(false); };
    }, [ctx]);

    // a skeleton Modal makes its body the placeholder; a skeleton prop of the body's own wins
    const mergedProps = {
      ...(ctx?.skeleton ? { skeleton: true } : undefined),
      ...props,
      id: props.id ?? ctx?.bodyId,
    };
    return <ThemedComponent theme={theme?.modal.body ?? defaultModalBodyTheme} ref={ref} {...mergedProps} />;
  }
);

ModalBody.displayName = 'ModalBody';
markModalPart(ModalBody, 'body');
