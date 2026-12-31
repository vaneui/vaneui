import React, { useRef, useCallback, useEffect, useId, cloneElement } from 'react';
import type { PopupTriggerProps } from './PopupTriggerProps';
import { Popup } from './Popup';
import { useControllableState } from '../../utils/controllableState';
import { getElementRef } from '../../utils/composeRefs';
import { useMergedRef } from '../../utils/mergedRef';
import { composeEventHandlers } from '../../utils/composeEventHandlers';
import { joinIds } from '../../utils/joinIds';
import { useTriggerLabelId } from '../../utils/triggerLabel';
import { hasPopupValue, useTriggerKind, useWarnNonButtonTrigger } from '../../utils/triggerAria';
import { isInOverlayFamily } from '../../utils/overlayStack';
import { registerTriggerSlot } from '../../utils/triggerSlot';

// Whether keyboard focus (:focus-visible) is on `el` or inside it. Engines without the selector say no.
function hasKeyboardFocus(el: Element | null): boolean {
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  if (!el || !active || !el.contains(active)) return false;
  try {
    return active.matches(':focus-visible');
  } catch {
    return false;
  }
}

// Whether focus is on `el` or inside it.
function hasFocus(el: Element | null): boolean {
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  return !!el && !!active && el.contains(active);
}

export function PopupTrigger({
  children,
  popup, // the old name of content
  content = popup,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  triggerOnClick,
  triggerOnHover,
  triggerOnFocus,
  openDelay = 0,
  closeDelay = 150,
  popupProps,
  popupId: popupIdProp,
  disabled = false,
}: PopupTriggerProps) {
  const popupRole = popupProps?.role || 'dialog';
  // a tooltip describes its trigger, so no aria-haspopup or aria-expanded, and aria-describedby only while open
  const isTooltip = popupRole === 'tooltip';
  const isHover = triggerOnHover ?? false;
  const isFocus = triggerOnFocus ?? false;
  const useClick = triggerOnClick ?? (!isHover && !isFocus);

  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const anchorRef = useRef<HTMLElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const generatedId = useId().replace(/:/g, '-');
  // an id in popupProps is the one the popup gets, so the trigger has to name it
  const popupId = popupProps?.id || popupIdProp || `popup-trigger-${generatedId}`;
  const prevOpenRef = useRef(false);
  // set while the focus returns to the trigger, whose onFocus would open the popup again
  const suppressOpenRef = useRef(false);
  // Whether focus is in the popup or was lost from it to the body: only then does it go back to the trigger.
  const focusInPopupRef = useRef(false);

  const openTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const clearTimers = useCallback(() => {
    if (openTimeoutRef.current) clearTimeout(openTimeoutRef.current);
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const handleOpen = useCallback(() => {
    clearTimers();
    if (openDelay > 0) {
      openTimeoutRef.current = setTimeout(() => setOpen(true), openDelay);
    } else {
      setOpen(true);
    }
  }, [openDelay, clearTimers, setOpen]);

  const handleClose = useCallback(() => {
    clearTimers();
    if (isHover && closeDelay > 0) {
      closeTimeoutRef.current = setTimeout(() => setOpen(false), closeDelay);
    } else {
      setOpen(false);
    }
  }, [isHover, closeDelay, clearTimers, setOpen]);

  // Disabling closes the popup, or it would come back when enabled again.
  const canReportClose = openProp === undefined || !!onOpenChange;
  useEffect(() => {
    if (!disabled) return;
    clearTimers();
    if (open && canReportClose) setOpen(false);
  }, [disabled, open, canReportClose, clearTimers, setOpen]);

  // Focus returns only when it would be lost, not when something else took it, and without a scroll from <body>.
  useEffect(() => {
    if (prevOpenRef.current && !open) {
      const active = document.activeElement;
      const popup = popupRef.current;
      const focusLost = (!active || active === document.body) && focusInPopupRef.current;
      if (anchorRef.current && (focusLost || (!!popup && !!active && isInOverlayFamily(active, popup)))) {
        suppressOpenRef.current = true;
        anchorRef.current.focus(focusLost ? { preventScroll: true } : undefined);
        suppressOpenRef.current = false;
      }
      focusInPopupRef.current = false;
    }
    prevOpenRef.current = open;
  }, [open]);

  // Leaving for nothing (a press on the page) keeps it set, as that focus goes back to the trigger.
  const notePopupFocus = useCallback(() => { focusInPopupRef.current = true; }, []);
  const notePopupBlur = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    const popup = popupRef.current;
    if (next && !(popup && isInOverlayFamily(next, popup))) focusInPopupRef.current = false;
  }, []);

  // Set by an opening that the press itself caused (its focus, or the hover a tap emulates).
  const openedByPressRef = useRef(false);
  const handleToggle = useCallback((e: React.MouseEvent) => {
    const openedByPress = openedByPressRef.current;
    openedByPressRef.current = false;
    // the click of that press leaves it open; one without a pointer (detail 0) always toggles
    if (openedByPress && e.detail !== 0) return;
    if (open) handleClose();
    else handleOpen();
  }, [open, handleOpen, handleClose]);

  // Trigger and popup are one group, so moving the focus between them keeps it open (WCAG 1.4.13).
  const handleFocusOut = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    // a popup opened from inside this one (a menu, a nested popup) is part of it
    const popup = popupRef.current;
    if (anchorRef.current?.contains(next) || (next && popup && isInOverlayFamily(next, popup))) return;
    handleClose();
  }, [handleClose]);

  // The pointer leaving ends the hover only: keyboard focus on the trigger, or focus in the popup, keeps it open.
  const handlePointerLeave = useCallback(() => {
    if (hasKeyboardFocus(anchorRef.current) || hasFocus(popupRef.current)) return;
    handleClose();
  }, [handleClose]);

  // A tap sends mouse events and focuses too, so the last pointer type tells it from a mouse.
  const touchRef = useRef(false);
  const notePointerType = useCallback((e: React.PointerEvent) => {
    touchRef.current = e.pointerType === 'touch';
  }, []);
  const ignoresTouch = isTooltip;

  const handleTriggerFocus = useCallback((e: React.FocusEvent) => {
    if (suppressOpenRef.current) return;
    if (ignoresTouch && touchRef.current) return;
    if (!open) openedByPressRef.current = true;
    // Keyboard focus shows it at once: a screen reader reads the description as the focus lands.
    let keyboardFocus = false;
    try {
      keyboardFocus = (e.currentTarget as Element).matches(':focus-visible');
    } catch {
      // an engine without :focus-visible keeps the delay
    }
    if (keyboardFocus) {
      clearTimers();
      setOpen(true);
    } else {
      handleOpen();
    }
  }, [open, handleOpen, clearTimers, setOpen, ignoresTouch]);

  const triggerHandlers: Record<string, React.EventHandler<React.SyntheticEvent>> = {};

  if (!disabled) {
    const childProps = (children as React.ReactElement<Record<string, unknown>>).props;

    const compose = (name: string, handler: (e: React.SyntheticEvent) => void) =>
      (e: React.SyntheticEvent) => {
        const original = childProps?.[name];
        if (typeof original === 'function') (original as (e: React.SyntheticEvent) => void)(e);
        handler(e);
      };

    if (useClick) {
      triggerHandlers.onClick = compose('onClick', (e) => handleToggle(e as React.MouseEvent));
    }
    if (isHover) {
      // By pointer events, which a disabled button gets too: React drops its mouse events. A tap uses mouse events.
      triggerHandlers.onPointerEnter = compose('onPointerEnter', (e) => {
        const pointer = e as React.PointerEvent;
        notePointerType(pointer);
        if (pointer.pointerType !== 'touch') handleOpen();
      });
      triggerHandlers.onPointerLeave = compose('onPointerLeave', (e) => {
        if ((e as React.PointerEvent).pointerType !== 'touch') handlePointerLeave();
      });
      triggerHandlers.onMouseEnter = compose('onMouseEnter', () => {
        if (ignoresTouch && touchRef.current) return;
        if (!open) openedByPressRef.current = true;
        handleOpen();
      });
      triggerHandlers.onMouseLeave = compose('onMouseLeave', () => handlePointerLeave());
    }
    // keyboard focus opens in hover mode too; blur uses the focus-group check
    if (isHover || isFocus) {
      triggerHandlers.onFocus = compose('onFocus', (e) => handleTriggerFocus(e as React.FocusEvent));
      triggerHandlers.onBlur = compose('onBlur', (e) => {
        touchRef.current = false;
        handleFocusOut(e as React.FocusEvent);
      });
      if (ignoresTouch && !isHover) {
        triggerHandlers.onPointerEnter = compose('onPointerEnter', (e) => notePointerType(e as React.PointerEvent));
      }
      if (ignoresTouch || useClick) {
        triggerHandlers.onPointerDown = compose('onPointerDown', (e) => {
          openedByPressRef.current = false;
          notePointerType(e as React.PointerEvent);
        });
      }
    }
  }


  // The ARIA depends on the element (see useTriggerKind). aria-controls only while open, or it names nothing.
  const triggerKind = useTriggerKind(anchorRef, children);
  useWarnNonButtonTrigger('PopupTrigger', anchorRef, isTooltip ? 'button' : triggerKind);
  const ownAria = (children as React.ReactElement<React.AriaAttributes>).props ?? {};
  const controls = joinIds(ownAria['aria-controls'], !disabled && open ? popupId : undefined);

  let triggerAria: Record<string, unknown>;
  if (isTooltip) {
    triggerAria = { 'aria-describedby': joinIds(ownAria['aria-describedby'], !disabled && open ? popupId : undefined) };
  } else if (triggerKind === 'combobox') {
    triggerAria = { 'aria-expanded': !disabled && open, 'aria-haspopup': hasPopupValue(popupRole), 'aria-controls': controls };
  } else if (triggerKind === 'button') {
    triggerAria = {
      'aria-expanded': disabled ? undefined : open,
      'aria-haspopup': disabled ? undefined : hasPopupValue(popupRole),
      'aria-controls': controls,
    };
  } else {
    triggerAria = { 'aria-controls': controls };
  }

  // The popup is named by its trigger unless the app names it or it is a tooltip; a field lends its label.
  const popupHasOwnName = Boolean(popupProps?.['aria-label'] || popupProps?.['aria-labelledby']);
  const popupName = useTriggerLabelId(
    anchorRef,
    (children as React.ReactElement<{ id?: string }>).props?.id,
    `popup-trigger-anchor-${generatedId}`,
    !isTooltip && !popupHasOwnName,
  );

  // the app's own ref on the trigger is kept, which cloneElement would replace
  const triggerRef = useMergedRef(getElementRef<HTMLElement>(children), anchorRef);
  const triggerElement = cloneElement(children, {
    ref: triggerRef,
    ...triggerAria,
    ...triggerHandlers,
  } as Record<string, unknown>);

  // open while the focus or the pointer is in the popup, closed when it leaves both popup and trigger
  const popupGroupHandlers = (isHover || isFocus)
    ? {
        onFocus: composeEventHandlers(popupProps?.onFocus, clearTimers),
        onBlur: composeEventHandlers(popupProps?.onBlur, handleFocusOut),
        ...(isHover
          ? {
              onMouseEnter: composeEventHandlers(popupProps?.onMouseEnter, clearTimers),
              onMouseLeave: composeEventHandlers(popupProps?.onMouseLeave, handlePointerLeave),
            }
          : {}),
      }
    : {};

  return (
    <>
      {triggerElement}
      <Popup
        ref={popupRef}
        open={open}
        onClose={handleClose}
        anchorRef={anchorRef}
        id={popupId}
        {...popupName}
        disabled={disabled}
        // only on a click: hover, focus and tooltip modes must never take the focus
        autoFocus={useClick && !isTooltip}
        {...popupProps}
        {...popupGroupHandlers}
        onFocusCapture={(e: React.FocusEvent<HTMLDivElement>) => {
          notePopupFocus();
          popupProps?.onFocusCapture?.(e);
        }}
        onBlurCapture={(e: React.FocusEvent<HTMLDivElement>) => {
          notePopupBlur(e);
          popupProps?.onBlurCapture?.(e);
        }}
      >
        {content}
      </Popup>
    </>
  );
}

PopupTrigger.displayName = 'PopupTrigger';
// a Tooltip around a PopupTrigger moves onto its trigger
registerTriggerSlot(PopupTrigger, 'children');
