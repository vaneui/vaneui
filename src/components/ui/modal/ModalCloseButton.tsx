import { forwardRef, useCallback, useMemo, type MouseEvent } from 'react';
import type { ModalCloseButtonProps } from './ModalCloseButtonProps';
import { ThemedComponent } from '../../themedComponent';
import { useTheme } from '../../themeContext';
import { mergeDefaults } from '../../utils/deepMerge';
import { useModalContext } from './ModalContext';
import { markModalPart } from './modalParts';
import { cancelIfDisabled } from '../../utils/disabledLink';
// looks like a Button by design; its own theme node holds only its default props
import { defaultButtonTheme } from '../button/defaultButtonTheme';
import { defaultModalCloseButtonTheme } from './defaultModalCloseButtonTheme';

export const ModalCloseButton = forwardRef<HTMLButtonElement, ModalCloseButtonProps>(
  function ModalCloseButton({ className, children, onClick, ...props }, ref) {
    const theme = useTheme();
    const modalCtx = useModalContext();
    const buttonTheme = theme?.button.main ?? defaultButtonTheme;
    const closeNode = theme?.modal.closeButton ?? defaultModalCloseButtonTheme;
    const closeDefaults = closeNode.defaults;
    const hasChildren = children !== undefined && children !== null && children !== false;

    // Strongest first: own size, chosen Modal size one step down, provider default, sm in a plain Modal, own sm.
    const passed = modalCtx?.closeButtonSize;
    const modalSize = passed && (passed.chosen || !closeNode.hasCustomDefault('size')) ? passed.size : null;

    // As defaults, so any prop you pass wins. One with a label keeps Button's own defaults.
    const closeTheme = useMemo(() => {
      if (hasChildren) return buttonTheme;
      const withClose = mergeDefaults(buttonTheme.defaults as Record<string, boolean>, closeDefaults as Record<string, boolean>);
      const derived = buttonTheme.withDefaults(
        (modalSize ? mergeDefaults(withClose, { [modalSize]: true }) : withClose) as typeof buttonTheme.defaults
      );
      // withDefaults resets extraClasses; keep an outer ThemeProvider's
      derived.extraClasses = buttonTheme.extraClasses;
      return derived;
    }, [buttonTheme, closeDefaults, hasChildren, modalSize]);

    // your onClick runs first, and event.preventDefault() in it keeps the modal open; a disabled one does nothing
    const disabled = props.disabled;
    const handleClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
      if (cancelIfDisabled(event, disabled)) return;
      onClick?.(event);
      if (!event.defaultPrevented) modalCtx?.onClose?.();
    }, [onClick, modalCtx, disabled]);

    return (
      <ThemedComponent
        theme={closeTheme}
        tag="button"
        // a className prop would replace vane-modal-close
        className={[hasChildren ? undefined : 'vane-modal-close', className].filter(Boolean).join(' ') || undefined}
        type="button"
        // the × needs a name; a labelled button takes its name from its text
        aria-label={hasChildren ? undefined : 'Close'}
        ref={ref}
        {...props}
        {...{ onClick: handleClick }}
      >
        {hasChildren ? children : (
          <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        )}
      </ThemedComponent>
    );
  }
);

ModalCloseButton.displayName = 'ModalCloseButton';
markModalPart(ModalCloseButton, 'closeButton');
