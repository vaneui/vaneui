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
import { usePortalContext, portalContextAttributes } from '../../utils/portalContext';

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
    // rendered at the end of <body>, the overlay takes the direction, language, data-theme, seeds
    // and corner scales of the place it is rendered in, read from a marker left there while it
    // opens: the overlay opens in the render after the one that asks it to, before the browser paints
    const asked = open && (!portal || hydrated);
    const { context: portalContext, marker: portalMarker, ready: portalReady } = usePortalContext(portal && asked);
    const effectiveOpen = asked && portalReady;
    const { mounted, state } = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    // An Overlay rendered in place that is not fixed (an `absolute` scrim over one card) is placed
    // by its container: in the top layer its containing block would be the viewport, so it stays out
    // and keeps its z-index in the stacking order. A fixed one covers the screen either way and goes
    // to the top layer like a portaled one, so no ancestor's transform or overflow clips it.
    const inTopLayer = () => {
      const el = overlayRef.current;
      return portal || !el || getComputedStyle(el).position === 'fixed';
    };
    // its place in the stacking order and the Escape order is taken in the render that asks it to
    // open, so it stacks under a Popup asked to open in the same update and rendered after it
    const zIndex = useStackingContext(asked, 'overlay', overlayRef, undefined, inTopLayer, effectiveOpen);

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
      if (!asked) return;
      const getOverlay = () => overlayRef.current;
      if (dismissible) return pushEscapeHandler(() => onCloseRef.current?.(), getOverlay);
      if (blocksEscape) return pushEscapeHandler(ignoreEscape, getOverlay);
    }, [asked, dismissible, blocksEscape]);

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

    // while it opens, only the marker its context is read from
    if (!mounted && !keepMounted) return portalMarker;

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
          ...(portal ? portalContextAttributes(portalContext) : undefined),
          ...props,
          pointerEventsNone,
          className: [isHidden ? 'hidden' : undefined, consumerClassName].filter(Boolean).join(' ') || undefined,
          onClick: composeEventHandlers(consumerOnClick, handleClick),
          style: {
            '--z-index': zIndex,
            ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
            ...(portal ? portalContext?.style : undefined),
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
      return <>{portalMarker}{createPortal(content, document.body)}</>;
    }

    return content;
  }
);

Overlay.displayName = 'Overlay';
