import { forwardRef, useCallback, useMemo, type MouseEvent } from 'react';
import type { ModalCloseButtonProps } from './ModalCloseButtonProps';
import { ThemedComponent } from '../../themedComponent';
import { useTheme } from '../../themeContext';
import { mergeDefaults } from '../../utils/deepMerge';
import { useModalContext } from './ModalContext';
import { markModalPart } from './modalParts';
import { cancelIfDisabled } from '../../utils/disabledLink';
// renders through Button's main theme by design; its own sub-theme node only
// contributes the close-button default props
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

    // Inside a Modal the × is one size below the dialog. Strongest first: a size prop on the ×, a
    // Modal size that was chosen (one step down), a ThemeProvider default for modal.closeButton,
    // the Modal's built-in md (one step down, sm), the ×'s own built-in sm (outside a Modal).
    const passed = modalCtx?.closeButtonSize;
    const modalSize = passed && (passed.chosen || !closeNode.hasCustomDefault('size')) ? passed.size : null;

    // The × defaults merge in at the defaults level, so a prop you pass (lg, danger, ...) wins over
    // them per category. A labelled button (children) keeps Button's own defaults: the × look is
    // for the icon only.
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

    // your onClick runs first; call event.preventDefault() in it to keep the modal open. A disabled
    // one, by its prop or by a <fieldset disabled> around it, runs neither and keeps the modal open.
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
        // merge a consumer className with the identity class (a plain
        // className prop would otherwise replace vane-modal-close)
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
