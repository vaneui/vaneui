import { forwardRef, useEffect, Children, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { ModalHeaderProps } from "./ModalHeaderProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useModalContext } from './ModalContext';
import { getModalPart, markModalPart } from './modalParts';
import { defaultModalHeaderTheme } from './defaultModalHeaderTheme';
import { SKELETON_PLACEHOLDER_PROPS } from '../../utils/inertProps';

export const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  function ModalHeader(props, ref) {
    const theme = useTheme();
    const ctx = useModalContext();

    const { children, ...rest } = props;

    // The id is on a span around the title only, or the dialog's name would end in "Close".
    const titleChildren: ReactNode[] = [];
    const actionChildren: ReactNode[] = [];
    Children.toArray(children).forEach(child => {
      if (isValidElement(child) && getModalPart(child.type) === 'closeButton') {
        actionChildren.push(child);
      } else {
        titleChildren.push(child);
      }
    });

    // A header with only a close button must not register a title, or the name would point at an empty span.
    const hasTitle = titleChildren.length > 0;
    useEffect(() => {
      if (!hasTitle) return;
      ctx?.setTitleMounted(true);
      return () => { ctx?.setTitleMounted(false); };
    }, [ctx, hasTitle]);

    // In a skeleton Modal only the title is a placeholder, so the dialog can be closed while it loads.
    const titlePlaceholder = ctx?.skeleton && rest.skeleton === undefined ? SKELETON_PLACEHOLDER_PROPS : undefined;

    return (
      <ThemedComponent theme={theme?.modal.header ?? defaultModalHeaderTheme} ref={ref} {...rest}>
        <span id={ctx?.titleId} className="contents" {...titlePlaceholder}>{titleChildren}</span>
        {actionChildren}
      </ThemedComponent>
    );
  }
);

ModalHeader.displayName = 'ModalHeader';
markModalPart(ModalHeader, 'header');
