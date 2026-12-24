import React, { useRef, useCallback, useEffect, useId, cloneElement } from 'react';
import type { PopupTriggerProps } from './PopupTriggerProps';
import { Popup } from './Popup';
import { useControllableState } from '../../utils/controllableState';
import { composeRefs, getElementRef } from '../../utils/composeRefs';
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
  // tooltip semantics differ from disclosure semantics: the trigger is
  // DESCRIBED BY the tooltip, and aria-haspopup/aria-expanded do not apply
  // (haspopup has no "tooltip" value). aria-describedby is emitted only while
  // the tooltip is open, as the popup unmounts when closed.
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
  // popupProps.id is spread onto the Popup after popupId, so it is the id the popup ends up with,
  // and the one aria-controls / aria-describedby must reference
  const popupId = popupProps?.id || popupIdProp || `popup-trigger-${generatedId}`;
  const prevOpenRef = useRef(false);
  // set only while we programmatically return focus to the trigger on close, so
  // a hover/focus trigger's onFocus doesn't immediately re-open the popup
  const suppressOpenRef = useRef(false);
  // Whether focus is in the popup, or dropped from it to the body (a press on something that takes
  // no focus). Focus that moved on to another element (Tab, Shift+Tab, a click on a control) clears
  // it, and so does focus that never went in (a tooltip, a hover card the pointer only passed over,
  // a field that opened its suggestions). Only focus that was in the popup goes back to the trigger
  // when the popup closes: sending the rest there focused a control the user had only pointed at,
  // and bounced Tab back to a field that opened a popup on focus.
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

  // Disabling closes the popup and drops a pending open. Without this the open state outlived the
  // disabled spell (the trigger's handlers are gone, so a pointer leaving was never seen) and the
  // popup came back by itself when re-enabled.
  // A controlled popup with no onOpenChange keeps the state its owner set.
  const canReportClose = openProp === undefined || !!onOpenChange;
  useEffect(() => {
    if (!disabled) return;
    clearTimers();
    if (open && canReportClose) setOpen(false);
  }, [disabled, open, canReportClose, clearTimers, setOpen]);

  // Return focus to the trigger when the popup closes and focus would otherwise
  // be lost (Escape / click-outside) or trapped in the now-removed popup (or a
  // popup opened from it). Focus that something else took on purpose stays: a
  // field the popup's action showed, or what a press outside landed on. For
  // hover/focus modes the suppress flag stops the returned focus from
  // re-opening the popup. Focus that had dropped to the body (a press outside on
  // something that takes no focus) goes back without scrolling, so the page does
  // not jump to a trigger the user has scrolled away from.
  useEffect(() => {
    if (prevOpenRef.current && !open) {
      const active = document.activeElement;
      const popup = popupRef.current;
      const focusLost = (!active || active === document.body) && focusInPopupRef.current;
      if (anchorRef.current && (focusLost || (!!popup && !!active && isInOverlayFamily(active, popup)))) {
        if (!useClick) suppressOpenRef.current = true;
        anchorRef.current.focus(focusLost ? { preventScroll: true } : undefined);
      }
      focusInPopupRef.current = false;
    }
    prevOpenRef.current = open;
  }, [open, useClick]);

  // Focus entering the popup, and leaving it for another element (Tab, Shift+Tab, a click on a
  // control) or for nothing (a press on the page). Leaving for nothing keeps it set: that focus is
  // lost from the popup and goes back to the trigger when the popup closes.
  const notePopupFocus = useCallback(() => { focusInPopupRef.current = true; }, []);
  const notePopupBlur = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    const popup = popupRef.current;
    if (next && !(popup && isInOverlayFamily(next, popup))) focusInPopupRef.current = false;
  }, []);

  const handleToggle = useCallback(() => {
    if (open) handleClose();
    else handleOpen();
  }, [open, handleOpen, handleClose]);

  // A "focus out" closes only when focus left BOTH the trigger and the popup.
  // Moving focus between them (they form one focus group) keeps the popup open
  // so keyboard users can reach its content (SC 1.4.13), instead of closing on
  // the trigger's blur before focus has landed in the popup.
  const handleFocusOut = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    // a popup opened from inside this one (a menu, a nested popup) is part of it
    const popup = popupRef.current;
    if (anchorRef.current?.contains(next) || (next && popup && isInOverlayFamily(next, popup))) return;
    handleClose();
  }, [handleClose]);

  // The pointer leaving takes away the hover, not the focus that also shows the popup: keyboard
  // focus on the trigger, or focus in the popup, keeps it open (SC 1.4.13), and leaving focus closes it.
  const handlePointerLeave = useCallback(() => {
    if (hasKeyboardFocus(anchorRef.current) || hasFocus(popupRef.current)) return;
    handleClose();
  }, [handleClose]);

  // A tap fires the compatibility mouse events and focuses the trigger, so it opened a tooltip that
  // then stayed open until the next tap elsewhere. A tooltip is for hover and keyboard focus: the
  // pointer type of the last press or entry tells a tap from a mouse, and blur clears it.
  const touchRef = useRef(false);
  const notePointerType = useCallback((e: React.PointerEvent) => {
    touchRef.current = e.pointerType === 'touch';
  }, []);
  const ignoresTouch = isTooltip;

  const handleTriggerFocus = useCallback((e: React.FocusEvent) => {
    if (suppressOpenRef.current) { suppressOpenRef.current = false; return; }
    if (ignoresTouch && touchRef.current) return;
    // Keyboard focus shows the popup at once: the delay is for a pointer passing over, and a
    // screen reader reads a tooltip's description as focus lands, which a delay would miss.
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
  }, [handleOpen, clearTimers, setOpen, ignoresTouch]);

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
      triggerHandlers.onClick = compose('onClick', () => handleToggle());
    }
    if (isHover) {
      // A mouse or pen opens and closes it by its pointer events, which reach a disabled or
      // loading button too: React drops the mouse events of a disabled button, so a Tooltip that
      // says why the action is off never opened. A tap's pointer events (type touch) are left to
      // the compatibility mouse events, as before: they open a hover card and no tooltip, and the
      // pointerleave that follows a lifted finger closes nothing. The mouse events of a mouse
      // repeat the open or the close at the same moment.
      triggerHandlers.onPointerEnter = compose('onPointerEnter', (e) => {
        const pointer = e as React.PointerEvent;
        notePointerType(pointer);
        if (pointer.pointerType !== 'touch') handleOpen();
      });
      triggerHandlers.onPointerLeave = compose('onPointerLeave', (e) => {
        if ((e as React.PointerEvent).pointerType !== 'touch') handlePointerLeave();
      });
      triggerHandlers.onMouseEnter = compose('onMouseEnter', () => {
        if (!(ignoresTouch && touchRef.current)) handleOpen();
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
      if (ignoresTouch) {
        if (!isHover) triggerHandlers.onPointerEnter = compose('onPointerEnter', (e) => notePointerType(e as React.PointerEvent));
        triggerHandlers.onPointerDown = compose('onPointerDown', (e) => notePointerType(e as React.PointerEvent));
      }
    }
  }


  // The ARIA the trigger takes depends on the element it renders, which for a component trigger
  // (an Input, a Badge, a Card) is known only once it is in the page: see useTriggerKind.
  //  - a button or link: aria-haspopup (for the popup roles ARIA has a value for), aria-expanded
  //    and, while open, aria-controls (the disclosure pattern)
  //  - role="combobox": the same; aria-expanded is required on a combobox, also when disabled
  //  - a text field, textarea or select, or a non-widget element (a div, span or image):
  //    aria-controls alone (a global attribute). aria-expanded is not allowed there; a consumer
  //    wanting the combobox pattern gives the field role="combobox"
  // The popup unmounts when closed, so aria-controls is set only while it is open: an id that
  // points at nothing would be a dangling IDREF.
  const triggerKind = useTriggerKind(anchorRef, children);
  useWarnNonButtonTrigger('PopupTrigger', anchorRef, isTooltip ? 'button' : triggerKind);
  const controls = !disabled && open ? popupId : undefined;

  let triggerAria: Record<string, unknown>;
  if (isTooltip) {
    triggerAria = { 'aria-describedby': !disabled && open ? popupId : undefined };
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

  // The popup takes its accessible name from the trigger (a dialog without a name is an ARIA
  // violation), unless it is a tooltip, which is named by its own text, or the consumer named it.
  // The trigger gets an id only for this reference, and only when it has none of its own; a field
  // lends the popup its label instead (its value is what a reference to it would read).
  const popupHasOwnName = Boolean(popupProps?.['aria-label'] || popupProps?.['aria-labelledby']);
  const popupName = useTriggerLabelId(
    anchorRef,
    (children as React.ReactElement<{ id?: string }>).props?.id,
    `popup-trigger-anchor-${generatedId}`,
    !isTooltip && !popupHasOwnName,
  );

  // compose with the trigger's own ref — cloneElement would silently
  // replace a ref the consumer attached to their trigger element
  const triggerElement = cloneElement(children, {
    ref: composeRefs(getElementRef(children), anchorRef),
    ...triggerAria,
    ...triggerHandlers,
  } as Record<string, unknown>);

  // popup-side focus-group handlers: keep it open while focus (or, in hover
  // mode, the pointer) is within it; close when it leaves the whole group
  const popupGroupHandlers = (isHover || isFocus)
    ? {
        onFocus: () => { clearTimers(); },
        onBlur: (e: React.FocusEvent) => handleFocusOut(e),
        ...(isHover
          ? { onMouseEnter: () => { clearTimers(); }, onMouseLeave: () => handlePointerLeave() }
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
        // click-opened dialogs portal to document.body, breaking Tab order —
        // move focus in on open; never steal focus for hover/focus modes or
        // tooltips (consumer popupProps can override)
        autoFocus={useClick && !isTooltip}
        {...popupGroupHandlers}
        {...popupProps}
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
