import { forwardRef, useEffect, useId } from 'react';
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

    // each body has an id of its own, as a Modal can hold several
    const generatedId = `modal-body-${useId().replace(/:/g, '-')}`;
    const id = props.id ?? (ctx ? generatedId : undefined);
    const registerBody = ctx?.registerBody;
    useEffect(() => (id === undefined ? undefined : registerBody?.(id)), [registerBody, id]);

    // a skeleton Modal makes its body the placeholder; a skeleton prop of the body's own wins
    const mergedProps = {
      ...(ctx?.skeleton ? { skeleton: true } : undefined),
      ...props,
      id,
    };
    return <ThemedComponent theme={theme?.modal.body ?? defaultModalBodyTheme} ref={ref} {...mergedProps} />;
  }
);

ModalBody.displayName = 'ModalBody';
markModalPart(ModalBody, 'body');
