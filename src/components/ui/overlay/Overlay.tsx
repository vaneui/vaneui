import React, { forwardRef, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { OverlayProps } from "./OverlayProps";
import { useTheme } from "../../themeContext";
import { ThemedComponent } from "../../themedComponent";
import { defaultOverlayTheme } from "./defaultOverlayTheme";
import { useTransition } from '../../utils/transition';
import { useStackingContext } from '../../utils/stackingContext';
import { pushEscapeHandler, ignoreEscape } from '../../utils/escapeStack';
import { registerOverlay } from '../../utils/overlayStack';
import { composeEventHandlers } from '../../utils/composeEventHandlers';
import { useMergedRef } from '../../utils/mergedRef';
import { useHydrated } from '../../utils/useHydrated';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';

export const Overlay = forwardRef<HTMLDivElement, OverlayProps>(
  function Overlay(
    {
      open = true,
      onClose,
      portal = true,
      keepMounted = false,
      noAnimation = false,
      transitionDuration = 200,
      onEnterComplete,
      onExitComplete,
      pointerEventsNone,
      children,
      onClick: consumerOnClick,
      style: consumerStyle,
      className: consumerClassName,
      ...props
    },
    ref
  ) {
    const theme = useTheme();
    const overlayRef = useRef<HTMLDivElement>(null);
    const mergedRef = useMergedRef(ref, overlayRef);
    // only the portal path lacks server markup, so only it waits for hydration
    const hydrated = useHydrated();
    const effectiveOpen = open && (!portal || hydrated);
    const { mounted, state } = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    // An Overlay rendered in place that is not fixed (an `absolute` scrim over one card) is placed
    // by its container: in the top layer its containing block would be the viewport, so it stays out
    // and keeps its z-index in the stacking order. A fixed one covers the screen either way and goes
    // to the top layer like a portaled one, so no ancestor's transform or overflow clips it.
    const inTopLayer = () => {
      const el = overlayRef.current;
      return portal || !el || getComputedStyle(el).position === 'fixed';
    };
    const zIndex = useStackingContext(effectiveOpen, 'overlay', overlayRef, undefined, inTopLayer);

    // keyboard parity with backdrop click-to-close: Escape dismisses a
    // dismissible (onClose) overlay — only the topmost one, via the shared stack.
    // A portaled overlay without onClose (a "Saving..." scrim) covers the page and takes
    // Escape without closing, so a dialog beneath it does not close instead. One that lets
    // the pointer through, or sits in place inside its container, blocks nothing.
    // The entry is pushed once per open and calls the latest onClose through a ref: re-pushing it
    // whenever an inline onClose changes identity would move it above a Modal opened after it.
    const blocksEscape = portal && !pointerEventsNone;
    const onCloseRef = useRef(onClose);
    useIsomorphicLayoutEffect(() => {
      onCloseRef.current = onClose;
    });
    const dismissible = !!onClose;
    useEffect(() => {
      if (!effectiveOpen) return;
      if (dismissible) return pushEscapeHandler(() => onCloseRef.current?.(), overlayRef.current);
      if (blocksEscape) return pushEscapeHandler(ignoreEscape, overlayRef.current);
    }, [effectiveOpen, dismissible, blocksEscape]);

    // Join the shared overlay stack while open, so a Modal that is open at the same time leaves
    // this overlay usable instead of making it inert with the rest of the page. Only a portaled
    // overlay does: one rendered in place is part of whatever contains it, and registering it would
    // keep that whole container (often the app root) live behind a Modal.
    useEffect(() => {
      if (!effectiveOpen || !portal) return;
      const el = overlayRef.current;
      if (!el) return;
      return registerOverlay(el);
    }, [effectiveOpen, portal]);

    if (!mounted && !keepMounted) return null;

    const handleClick = (event: React.MouseEvent) => {
      // defaultPrevented lets a composed consumer onClick veto the close
      if (!pointerEventsNone && !event.defaultPrevented && event.target === event.currentTarget && onClose) {
        onClose();
      }
    };

    const isHidden = !mounted && keepMounted;

    const content = (
      <ThemedComponent
        ref={mergedRef}
        theme={theme?.overlay ?? defaultOverlayTheme}
        data-state={isHidden ? undefined : state}
        aria-hidden={isHidden || undefined}
        {...{
          ...props,
          pointerEventsNone,
          className: [isHidden ? 'hidden' : undefined, consumerClassName].filter(Boolean).join(' ') || undefined,
          onClick: composeEventHandlers(consumerOnClick, handleClick),
          style: {
            '--z-index': zIndex,
            ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
            ...consumerStyle,
          } as React.CSSProperties,
        }}
      >
        {children}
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
      return createPortal(content, document.body);
    }

    return content;
  }
);

Overlay.displayName = 'Overlay';
