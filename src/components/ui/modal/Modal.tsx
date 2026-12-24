import React, { forwardRef, useRef, useEffect, useId, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { ModalProps } from './ModalProps';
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
import type { SizeKey } from '../props';

// Any ModalHeader/ModalBody/ModalFooter among the children switches Modal
// from convenience mode (auto ModalBody wrapping) to compound mode (children
// rendered as-is). Children.toArray does not flatten Fragments, so the scan
// recurses through them; sub-components are identified by their static
// modal-part marker (survives memo()-style wrappers) instead of reference
// equality. A consumer component that merely renders a ModalHeader cannot be
// detected without rendering it — it falls back to convenience mode.
const containsModalSection = (nodes: React.ReactNode): boolean =>
  React.Children.toArray(nodes).some(child => {
    if (!React.isValidElement(child)) return false;
    if (child.type === React.Fragment) {
      return containsModalSection((child.props as { children?: React.ReactNode }).children);
    }
    const part = getModalPart(child.type);
    return part === 'header' || part === 'body' || part === 'footer';
  });

// A dialog's accessible name comes (in compound mode) from a ModalHeader that
// carries real title content — anything other than a close button. Mirror
// ModalHeader's own title/close split so the dev no-name warning agrees with
// how aria-labelledby is actually wired (a header with only a close button
// names nothing).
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
    const bodyId = `modal-body-${uniqueId.replace(/:/g, '-')}`;
    const [titleMounted, setTitleMounted] = useState(false);
    const [bodyMounted, setBodyMounted] = useState(false);

    // only the portal path lacks server markup, so only it waits for hydration
    const hydrated = useHydrated();
    // rendered at the end of <body>, the dialog takes the direction, language, data-theme, seeds
    // and corner scales of the place it is rendered in, read from a marker left there while it
    // opens: the dialog opens in the render after the one that asks it to, before the browser paints
    const asked = open && (!portal || hydrated);
    const { context: portalContext, marker: portalMarker, ready: portalReady } = usePortalContext(portal && asked);
    const effectiveOpen = asked && portalReady;

    const overlayTransition = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    const contentTransition = useTransition(effectiveOpen, transitionDuration, noAnimation);
    // its place in the stacking order and the Escape order is taken in the render that asks it to
    // open, so it stacks under a Popup asked to open in the same update and rendered after it
    const zIndex = useStackingContext(asked, 'modal', overlayRef, undefined, undefined, effectiveOpen);

    const mergedRef = useMergedRef(ref, contentRef);

    useScrollLock(effectiveOpen && scrollLock);

    // while the content is a placeholder it takes no focus; the initial focus runs again when it loads
    const focusTrapOptions = useMemo(
      () => ({ returnFocus, initialFocus, contentPending: skeleton }),
      [returnFocus, initialFocus, skeleton]
    );
    // neutralize the page behind the dialog for AT/focus (the focus trap only
    // guards the Tab boundary); skips the dialog's own portal and any overlay
    // portaled out of it (e.g. an in-modal menu).
    // Declared before useFocusTrap: cleanups run in order, and inert must lift before focus returns.
    useInertBackground(effectiveOpen && inertBackground, overlayRef);
    useFocusTrap(contentRef, effectiveOpen && focusTrap, focusTrapOptions);

    // join the shared overlay stack while open, so any OTHER open dialog's
    // background-inert pass spares this modal's portal (without this, two
    // simultaneously-open modals would inert each other's dialog).
    // A modal rendered in place (portal off) inside another overlay is that
    // overlay's child: it runs its effects first, so without the link Escape
    // would reach the outer overlay before this one. A portaled modal is the
    // child of the overlay it was opened from (a button in a popup): without
    // the link a press in the dialog is a press outside that popup, which
    // closes the popup and, when the modal is rendered inside it, the modal too.
    const focusedAtOpenRef = useFocusedAtOpen(effectiveOpen);
    useEffect(() => {
      if (!effectiveOpen) return;
      const el = overlayRef.current;
      if (!el) return;
      const parent = (el.parentElement?.closest('.vane-overlay, .vane-popup') as HTMLElement | null | undefined)
        ?? findOverlayContaining(focusedAtOpenRef.current);
      return registerOverlay(el, parent ?? null, contentRef.current);
    }, [effectiveOpen]);

    // stable ref so the Escape entry below is pushed once per open: re-pushing whenever an
    // inline onClose changes identity would move this modal above one that opened after it
    const onCloseRef = useRef(onClose);
    useIsomorphicLayoutEffect(() => {
      onCloseRef.current = onClose;
    });

    // only the topmost floating element closes on Escape. With closeOnEscape off the dialog still
    // takes its turn, doing nothing, so Escape cannot close a dialog beneath it instead.
    useEffect(() => {
      if (!asked) return;
      return pushEscapeHandler(closeOnEscape ? () => onCloseRef.current() : ignoreEscape, () => overlayRef.current);
    }, [asked, closeOnEscape]);

    // A click lands on the nearest common ancestor of where the press started and where it ended,
    // so pressing inside the dialog and releasing over the backdrop (dragging to select text in a
    // field), or the other way round, clicks the backdrop. Remember where the last press began and
    // ended: only a press that started and ended on the backdrop may close the modal. Capture
    // phase, so a child that stops the event's propagation cannot hide the press. Only the
    // backdrop's own clicks close it, so clicks inside the dialog are left to propagate: listeners
    // on the document (delegated analytics, a widget that closes on a click outside itself) see them.
    const pressStartedInDialogRef = useRef(false);
    const pressEndedInDialogRef = useRef(false);
    // A press on the backdrop also closes a popup open in this dialog (a menu), on mousedown. One
    // click closes one layer, as Escape does: remember the press and this dialog's popups at that
    // moment, and let the click close the dialog only if the press closed none of them.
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

    // The dialog's size, handed to its close buttons one step down: the size prop, else the
    // theme's (a ThemeProvider default for modal.content, else the built-in md). Only the first two
    // are chosen (md written out too), so only they beat a ThemeProvider default for
    // modal.closeButton.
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
      () => ({ onClose, titleId, bodyId, setTitleMounted, setBodyMounted, skeleton, closeButtonSize }),
      [onClose, titleId, bodyId, skeleton, closeButtonSize]
    );

    const isCompoundMode = containsModalSection(children);
    // a dismissible dialog always offers a close affordance (decoupled from
    // `title`); opt out with withCloseButton={false}. With a title it sits in
    // the header; without one it floats in the dialog's top-right corner so
    // there's no empty header.
    const showCloseButton = withCloseButton ?? true;

    // dev-only: a dialog with no accessible name is an ARIA violation
    // (mirrors IconButton). Computed synchronously so it never false-fires —
    // an explicit aria-label/aria-labelledby, the convenience `title`, or a
    // compound ModalHeader carrying title content.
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

    // consumer onClick/style/className must COMPOSE with the internal
    // handlers and CSS variables, never replace them (a consumer onClick
    // would otherwise kill click-to-close; a consumer style would wipe
    // --z-index)
    const {
      onClick: overlayOnClick,
      onMouseDownCapture: overlayOnMouseDownCapture,
      onMouseUpCapture: overlayOnMouseUpCapture,
      style: overlayStyle,
      className: overlayClassName,
      ...restOverlayProps
    } = {
      ...overlayProps,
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

    // Tab pressed inside an iframe never reaches this document, so focus would leave the dialog from
    // an iframe at either end. A guard on each side of the dialog takes it and sends it back: the
    // guard after the dialog to its first stop, the one before it to its last.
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
          className: [isHidden ? 'hidden' : undefined, overlayClassName].filter(Boolean).join(' ') || undefined,
          onClick: composeEventHandlers(overlayOnClick, handleOverlayClick),
          onMouseDownCapture: composeEventHandlers(overlayOnMouseDownCapture, handleOverlayMouseDownCapture),
          onMouseUpCapture: composeEventHandlers(overlayOnMouseUpCapture, handleOverlayMouseUpCapture),
          style: { ...cssVars, ...(portal ? portalContext?.style : undefined), ...overlayStyle },
        }}
      >
        {focusGuards && focusGuard('last')}
        <ThemedComponent
          ref={mergedRef}
          theme={contentTheme}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleMounted ? titleId : undefined}
          aria-describedby={bodyMounted ? bodyId : undefined}
          // `skeleton` goes to the parts (ModalContext), not to the dialog: an inert dialog could
          // be neither focused nor closed, and the placeholder pulse replaced its open animation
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
      // SSR: the portal target can't exist server-side, and rendering the
      // content inline would hydrate differently than the client (which
      // portals to document.body) - render nothing; portaled content
      // appears after hydration
      // false on the server and on the hydrating render; also covers keepMounted content
      if (!hydrated) {
        return null;
      }
      return <>{portalMarker}{createPortal(content, document.body)}</>;
    }

    return content;
  }
);

Modal.displayName = 'Modal';
