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
    // opens a render later: a marker left in place first tells the direction, language and data-theme there
    const asked = open && (!portal || hydrated);
    const { context: portalContext, marker: portalMarker, ready: portalReady } = usePortalContext(portal && asked);
    const effectiveOpen = asked && portalReady;
    const { mounted, state } = useTransition(effectiveOpen, transitionDuration, noAnimation, { onEnterComplete, onExitComplete });
    // One in place that is not fixed covers its container, and in the top layer it would cover the screen instead.
    const inTopLayer = () => {
      const el = overlayRef.current;
      return portal || !el || getComputedStyle(el).position === 'fixed';
    };
    // takes its place when asked to open, so a Popup opened in the same update and rendered later is on top
    const zIndex = useStackingContext(asked, 'overlay', overlayRef, undefined, inTopLayer, effectiveOpen);

    // Escape closes the topmost one. A scrim without onClose takes the key, so a dialog under it stays open.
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

    // Only a portaled one joins the stack: one in place would keep its whole container live behind a Modal.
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
          // last, so that an app class for the display does not show a closed one
          className: [consumerClassName, isHidden ? 'hidden' : undefined].filter(Boolean).join(' ') || undefined,
          onClick: composeEventHandlers(consumerOnClick, handleClick),
          style: {
            '--z-index': zIndex,
            ...(transitionDuration !== 200 ? { '--transition-duration': `${transitionDuration}ms` } : undefined),
            ...(portal ? portalContext?.style : undefined),
            ...consumerStyle,
            ...(isHidden ? { display: 'none' } : undefined),
          } as React.CSSProperties,
        }}
      >
        {children}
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

Overlay.displayName = 'Overlay';
