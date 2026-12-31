import { forwardRef } from 'react';
import type { ModalFooterProps } from "./ModalFooterProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useModalContext } from './ModalContext';
import { markModalPart } from './modalParts';
import { defaultModalFooterTheme } from './defaultModalFooterTheme';

export const ModalFooter = forwardRef<HTMLDivElement, ModalFooterProps>(
  function ModalFooter(props, ref) {
    const theme = useTheme();
    const ctx = useModalContext();
    // a skeleton Modal makes its footer a placeholder; a skeleton prop of the footer's own wins
    const mergedProps = { ...(ctx?.skeleton ? { skeleton: true } : undefined), ...props };
    return themedElement(theme?.modal.footer ?? defaultModalFooterTheme, mergedProps, ref);
  }
);

ModalFooter.displayName = 'ModalFooter';
markModalPart(ModalFooter, 'footer');
