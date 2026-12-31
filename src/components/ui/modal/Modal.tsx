import React, { forwardRef, useRef, useEffect, useId, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { DeprecatedModalOverlayProps, ModalProps } from './ModalProps';
import { useTheme } from '../../themeContext';
import { ThemedComponent } from '../../themedComponent';
import { defaultModalContentTheme } from './defaultModalContentTheme';
import { defaultModalOverlayTheme } from './defaultModalOverlayTheme';
import { useScrollLock } from '../../utils/scrollLock';
import { focusEdgeStop, useFocusTrap } from '../../utils/focusTrap';
import { useInertBackground } from '../../utils/inertBackground';
import { registerOverlay, getDescendantOverlays, getOutsidePressDismissals, findOverlayContaining } from '../../utils/overlayStack';
import { useFocusedAtOpen } from '../../utils/focusedAtOpen';
import { useControllableState } from '../../utils/controllableState';
import { useTransition } from '../../utils/transition';
import { useStackingContext } from '../../utils/stackingContext';
import { useMergedRef } from '../../utils/mergedRef';
import { joinIds } from '../../utils/joinIds';
import { useHydrated } from '../../utils/useHydrated';
import { usePortalContext, portalContextAttributes } from '../../utils/portalContext';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';
import { pushEscapeHandler, ignoreEscape } from '../../utils/escapeStack';
import { composeEventHandlers } from '../../utils/composeEventHandlers';
import { ModalContext, MODAL_CLOSE_BUTTON_SIZE } from './ModalContext';
import { ModalHeader } from './ModalHeader';
import { ModalBody } from './ModalBody';
import { ModalFooter } from './ModalFooter';
import { ModalCloseButton } from './ModalCloseButton';
import { Row } from '../row/Row';
import { Title } from '../typography/title/Title';
import { getModalPart } from './modalParts';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';
import { withoutKeys } from '../../utils/withoutCategories';
import type { SizeKey } from '../props';

/** In `overlayProps` they do nothing, and the scrim would write them as attributes. */
const SCRIM_NO_EFFECT_KEYS: ReadonlySet<string> = new Set([
  'open', 'onClose', 'portal', 'keepMounted', 'noAnimation', 'transitionDuration', 'onEnterComplete', 'onExitComplete',
] satisfies (keyof DeprecatedModalOverlayProps)[]);

// Looks for parts through Fragments, by their marker. One that a component renders cannot be seen from here.
const containsModalSection = (nodes: React.ReactNode): boolean =>
  React.Children.toArray(nodes).some(child => {
    if (!React.isValidElement(child)) return false;
    if (child.type === React.Fragment) {
      return containsModalSection((child.props as { children?: React.ReactNode }).children);
    }
    const part = getModalPart(child.type);
    return part === 'header' || part === 'body' || part === 'footer';
  });

// A header names the dialog only with content other than a close button, split as ModalHeader splits it.
const compoundHeaderHasTitle = (nodes: React.ReactNode): boolean =>
  React.Children.toArray(nodes).some(child => {
    if (!React.isValidElement(child)) return false;
    if (child.type === React.Fragment) {
      return compoundHeaderHasTitle((child.props as { children?: React.ReactNode }).children);
    }
    if (getModalPart(child.type) !== 'header') return false;
    return React.Children.toArray((child.props as { children?: React.ReactNode }).children)
      .some(c => !(React.isValidElement(c) && getModalPart(c.type) === 'closeButton'));
  });

export const Modal = forwardRef<HTMLDivElement, ModalProps>(
  function Modal(
    {
      open: openProp,
      onClose: onCloseProp,
      defaultOpen = false,
      onOpenChange,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      scrollLock = true,
      focusTrap = true,
      inertBackground = true,
      returnFocus = true,
      initialFocus,
      overlayProps,
      keepMounted = false,
      noAnimation = false,
      transitionDuration = 200,
      fullScreen = false,
      portal = true,
      onEnterComplete,
      onExitComplete,
      title,
      footer,
      withCloseButton,
      skeleton = false,
      children,
      ...props
    },
    ref
  ) {
    const theme = useTheme();
    const contentRef = useRef<HTMLDivElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useControllableState({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
      hasExternalHandler: !!onCloseProp,
    });

    const onClose = useCallback(() => {
      onCloseProp?.();
      setOpen(false);
    }, [onCloseProp, setOpen]);

    const uniqueId = useId();
    const titleId = `modal-title-${uniqueId.replace(/:/g, '-')}`;
    const [titleMounted, setTitleMounted] = useState(false);
    const [bodyIds, setBodyIds] = useState<string[]>([]);
    const registerBody = useCallback((id: string) => {
      setBodyIds(ids => [...ids, id]);
      return () => setBodyIds(ids => ids.filter(other => other !== id));
    }, []);

    // only the portal path lacks server markup, so only it waits for hydration
    const hydrated = useHydrated();
    // opens a render later: a marker left in place first tells the direction, language and data-theme there
    const asked = open && (!portal || hydrated);
    const { context: portalContext, marker: portalMarker, ready: portalReady } = usePortalContext(portal && asked);
    const effectiveOpen = asked && portalReady;

    const overlayTransition = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    const contentTransition = useTransition(effectiveOpen, transitionDuration, noAnimation);
    // takes its place when asked to open, so a Popup opened in the same update and rendered later is on top
    const zIndex = useStackingContext(asked, 'modal', overlayRef, undefined, undefined, effectiveOpen);

    const mergedRef = useMergedRef(ref, contentRef);

    useScrollLock(effectiveOpen && scrollLock);

    // while the content is a placeholder it takes no focus; the initial focus runs again when it loads
    const focusTrapOptions = useMemo(
      () => ({ returnFocus, initialFocus, contentPending: skeleton }),
      [returnFocus, initialFocus, skeleton]
    );
    // Before useFocusTrap: cleanups run in order, and the page has to be usable before the focus goes back to it.
    useInertBackground(effectiveOpen && inertBackground, overlayRef);
    useFocusTrap(contentRef, effectiveOpen && focusTrap, focusTrapOptions);

    // joins the overlay stack as a child of the overlay it was opened from, so a press in it closes neither
    const focusedAtOpenRef = useFocusedAtOpen(effectiveOpen);
    useEffect(() => {
      if (!effectiveOpen) return;
      const el = overlayRef.current;
      if (!el) return;
      const parent = (el.parentElement?.closest('.vane-overlay, .vane-popup') as HTMLElement | null | undefined)
        ?? findOverlayContaining(focusedAtOpenRef.current);
      return registerOverlay(el, parent ?? null, contentRef.current);
    }, [effectiveOpen]);

    // a ref, so that a new onClose does not move this modal's Escape entry above one opened later
    const onCloseRef = useRef(onClose);
    useIsomorphicLayoutEffect(() => {
      onCloseRef.current = onClose;
    });

    // With closeOnEscape off it still takes its turn, so Escape does not close a dialog under it.
    useEffect(() => {
      if (!asked) return;
      return pushEscapeHandler(closeOnEscape ? () => onCloseRef.current() : ignoreEscape, () => overlayRef.current);
    }, [asked, closeOnEscape]);

    // Only a press that starts and ends on the backdrop closes: a click after a drag lands on the backdrop too.
    const pressStartedInDialogRef = useRef(false);
    const pressEndedInDialogRef = useRef(false);
    // One click closes one layer: not the dialog when the press has just closed a popup in it.
    const backdropPressRef = useRef<{ event: Event; popups: HTMLElement[] } | null>(null);
    const handleOverlayMouseDownCapture = (event: React.MouseEvent<HTMLElement>) => {
      pressStartedInDialogRef.current = event.target !== event.currentTarget;
      backdropPressRef.current = pressStartedInDialogRef.current
        ? null
        : { event: event.nativeEvent, popups: getDescendantOverlays(event.currentTarget) };
    };
    const handleOverlayMouseUpCapture = (event: React.MouseEvent) => {
      pressEndedInDialogRef.current = event.target !== event.currentTarget;
    };

    const handleOverlayClick = (event: React.MouseEvent) => {
      // every click ends the press it came from
      const pressTouchedDialog = pressStartedInDialogRef.current || pressEndedInDialogRef.current;
      const backdropPress = backdropPressRef.current;
      pressStartedInDialogRef.current = false;
      pressEndedInDialogRef.current = false;
      backdropPressRef.current = null;
      if (event.target !== event.currentTarget) return;
      const pressClosedPopup = !!backdropPress
        && getOutsidePressDismissals(backdropPress.event).some((el) => backdropPress.popups.includes(el));
      // defaultPrevented lets a composed consumer onClick veto the close
      if (closeOnOverlayClick && !event.defaultPrevented && !pressTouchedDialog && !pressClosedPopup) {
        onClose();
      }
    };

    // The close button is one step smaller. A size that was chosen beats a provider default for the button.
    const contentTheme = theme?.modal.content ?? defaultModalContentTheme;
    const ownSize = pickFirstTruthyKeyByCategory(props as Record<string, unknown>, {}, 'size') as SizeKey | undefined;
    const modalSize = ownSize
      ?? (pickFirstTruthyKeyByCategory({}, contentTheme.defaults as Record<string, unknown>, 'size') as SizeKey | undefined)
      ?? 'md';
    const closeButtonSizeChosen = ownSize !== undefined || contentTheme.setsDefault('size');
    const closeButtonSize = useMemo(
      () => ({ size: MODAL_CLOSE_BUTTON_SIZE[modalSize], chosen: closeButtonSizeChosen }),
      [modalSize, closeButtonSizeChosen]
    );

    // must run unconditionally before early return
    const contextValue = useMemo(
      () => ({ onClose, titleId, setTitleMounted, registerBody, skeleton, closeButtonSize }),
      [onClose, titleId, registerBody, skeleton, closeButtonSize]
    );

    const isCompoundMode = containsModalSection(children);
    // in the header beside a title, else in the corner of the dialog
    const showCloseButton = withCloseButton ?? true;

    // dev only: a dialog without a name breaks an ARIA rule
    const hasAccessibleName =
      title !== undefined
      || Boolean((props as Record<string, unknown>)['aria-label'])
      || Boolean((props as Record<string, unknown>)['aria-labelledby'])
      || (isCompoundMode && compoundHeaderHasTitle(children));
    useEffect(() => {
      if (process.env.NODE_ENV !== 'production' && open && !hasAccessibleName) {
        console.warn(
          'VaneUI: Modal has no accessible name — pass a `title`, render a ModalHeader, or set aria-label/aria-labelledby so screen readers can announce the dialog.'
        );
      }
    }, [open, hasAccessibleName]);

    const shouldMount = overlayTransition.mounted || keepMounted;
    // while it opens, only the marker its context is read from
    if (!shouldMount) return portalMarker;

    const isHidden = !overlayTransition.mounted && keepMounted;

    // the app's onClick, style and className are added to ours, never put in their place
    const {
      onClick: overlayOnClick,
      onMouseDownCapture: overlayOnMouseDownCapture,
      onMouseUpCapture: overlayOnMouseUpCapture,
      style: overlayStyle,
      className: overlayClassName,
      ...restOverlayProps
    } = {
      ...withoutKeys(overlayProps ?? {}, SCRIM_NO_EFFECT_KEYS),
      ...(fullScreen ? { transparent: true } : {}),
    };

    const {
      style: contentStyle,
      ...restProps
    } = props;

    const cssVars = {
      '--z-index': zIndex,
      ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
    } as React.CSSProperties;

    const contentDurationStyle = transitionDuration !== 200
      ? { '--transition-duration': `${transitionDuration}ms` } as React.CSSProperties
      : undefined;

    // A Tab inside an iframe never reaches this page, so a guard on each side sends the focus back in.
    const focusGuards = effectiveOpen && focusTrap && !isHidden;
    const focusGuard = (edge: 'first' | 'last') => (
      <span
        tabIndex={0}
        className="vane-focus-guard"
        data-vane-focus-guard=""
        onFocus={() => { if (contentRef.current) focusEdgeStop(contentRef.current, edge); }}
      />
    );

    const content = (
      <ThemedComponent
        ref={overlayRef}
        theme={theme?.modal.overlay ?? defaultModalOverlayTheme}
        data-state={isHidden ? undefined : overlayTransition.state}
        aria-hidden={isHidden || undefined}
        {...{
          ...(portal ? portalContextAttributes(portalContext) : undefined),
          ...restOverlayProps,
          // last, so that an app class for the display does not show a closed one
          className: [overlayClassName, isHidden ? 'hidden' : undefined].filter(Boolean).join(' ') || undefined,
          onClick: composeEventHandlers(overlayOnClick, handleOverlayClick),
          onMouseDownCapture: composeEventHandlers(overlayOnMouseDownCapture, handleOverlayMouseDownCapture),
          onMouseUpCapture: composeEventHandlers(overlayOnMouseUpCapture, handleOverlayMouseUpCapture),
          style: { ...cssVars, ...(portal ? portalContext?.style : undefined), ...overlayStyle, ...(isHidden ? { display: 'none' } : undefined) },
        }}
      >
        {focusGuards && focusGuard('last')}
        <ThemedComponent
          ref={mergedRef}
          theme={contentTheme}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleMounted ? titleId : undefined}
          aria-describedby={joinIds(...bodyIds)}
          // `skeleton` goes to the parts, not here: an inert dialog could be neither focused nor closed
          aria-busy={skeleton || undefined}
          data-state={isHidden ? undefined : contentTransition.state}
          {...{
            ...restProps,
            ...(fullScreen ? { sharp: true, wScreen: true, hScreen: true } : {}),
            style: { ...contentDurationStyle, ...contentStyle },
          }}
        >
          <ModalContext.Provider value={contextValue}>
            {isCompoundMode ? (
              children
            ) : (
              <>
                {title !== undefined && (
                  <ModalHeader>
                    {/* plain text gets the heading's font, size and weight */}
                    {typeof title === 'string' || typeof title === 'number' ? <Title>{title}</Title> : title}
                    {showCloseButton && <ModalCloseButton />}
                  </ModalHeader>
                )}
                {title === undefined && showCloseButton && (
                  <Row justifyEnd>
                    <ModalCloseButton />
                  </Row>
                )}
                <ModalBody>{children}</ModalBody>
                {footer !== undefined && (
                  <ModalFooter>{footer}</ModalFooter>
                )}
              </>
            )}
          </ModalContext.Provider>
        </ThemedComponent>
        {focusGuards && focusGuard('first')}
      </ThemedComponent>
    );

    if (portal) {
      // nothing on the server and in the hydrating render: there is no portal target, and the markup would differ
      if (!hydrated) {
        return null;
      }
      return <>{portalMarker}{createPortal(content, document.body)}</>;
    }

    return content;
  }
);

Modal.displayName = 'Modal';
