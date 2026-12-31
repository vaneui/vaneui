import React, { useRef, useState, useCallback, useId, useEffect, useMemo, cloneElement } from 'react';
import type { MenuProps } from './MenuProps';
import { MenuContext, useMenuContext, type MenuContextValue } from './MenuContext';
import { useControllableState } from '../../utils/controllableState';
import { Popup } from '../popup/Popup';
import { useTheme } from '../../themeContext';
// hands the menu's defaults to its Popup and Divider, at the cost of loading the whole theme registry
import { ThemeProvider } from '../../ThemeProvider';
import { defaultMenuPopupTheme } from './defaultMenuPopupTheme';
import { defaultMenuDividerTheme } from '../divider/defaultMenuDividerTheme';
import { ComponentKeys } from '../props';
import { getElementRef } from '../../utils/composeRefs';
import { useMergedRef } from '../../utils/mergedRef';
import { joinIds } from '../../utils/joinIds';
import { useTriggerLabelId } from '../../utils/triggerLabel';
import { registerTriggerSlot } from '../../utils/triggerSlot';
import { takesExpandedState, useTriggerKind, useWarnNonButtonTrigger } from '../../utils/triggerAria';
import { isInOverlayFamily } from '../../utils/overlayStack';
import { getTabStopFrom } from '../../utils/focusTrap';
import { isRtl } from '../../utils/direction';
import { useIsomorphicLayoutEffect } from '../../utils/isomorphicLayoutEffect';

export function Menu({
  children,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onClose: onCloseProp,
  closeOnItemClick = true,
  loop = true,
  disabled = false,
  transitionDuration = 150,
  ...popupProps
}: MenuProps) {
  const anchorRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // element as state too: an effect keyed on `open` alone never sees a late-mounted content
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  const setContentNode = useCallback((node: HTMLDivElement | null) => {
    contentRef.current = node;
    setContentEl(node);
  }, []);
  // an id given to the Menu is the popup's id, so aria-controls has to name it too
  const generatedMenuId = `menu-${useId().replace(/:/g, '-')}`;
  const menuId = (popupProps as { id?: string }).id || generatedMenuId;

  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    hasExternalHandler: !!onCloseProp,
  });

  // a Menu rendered inside another Menu's MenuContext is a submenu
  const parentCtx = useMenuContext();
  const isSubmenu = parentCtx !== null;

  const effectiveOpen = open && !disabled;

  const onCloseRef = useRef(onCloseProp);
  useEffect(() => {
    onCloseRef.current = onCloseProp;
  });

  // closes this level only (ArrowLeft, Escape, a click outside); the effect below returns the focus
  const closeSelf = useCallback(() => {
    setOpen(false);
    onCloseRef.current?.();
  }, [setOpen]);

  // Disabling an open menu closes it, or it would come back when enabled again.
  const canReportClose = openProp === undefined || !!onOpenChange || !!onCloseProp;
  useEffect(() => {
    if (disabled && open && canReportClose) closeSelf();
  }, [disabled, open, canReportClose, closeSelf]);

  // a chosen item closes this level and every menu above it
  const closeMenu = useCallback(() => {
    closeSelf();
    if (isSubmenu) parentCtx?.closeMenu();
  }, [closeSelf, isSubmenu, parentCtx]);

  const openMenu = useCallback(() => {
    if (!disabled) setOpen(true);
  }, [setOpen, disabled]);

  const toggleMenu = useCallback(() => {
    if (!effectiveOpen) {
      openMenu();
    } else if (!isSubmenu) {
      // the click on a submenu's trigger often comes after the hover that opened it, so it never closes one
      closeMenu();
    }
  }, [effectiveOpen, isSubmenu, closeMenu, openMenu]);

  // Tab closes the whole tree and goes on from the root trigger. The library moves it, as engines differ here.
  const tabTargetFromTrigger = useCallback((backwards: boolean): HTMLElement | null => {
    if (isSubmenu && parentCtx) return parentCtx.tabTargetFromTrigger(backwards);
    const trigger = anchorRef.current;
    if (!trigger) return null;
    const popup = contentRef.current;
    return getTabStopFrom(trigger, backwards, (el) => !!popup && isInOverlayFamily(el, popup));
  }, [isSubmenu, parentCtx]);

  // the open child submenu at this level, closed when the pointer moves to a sibling item
  const openSubmenuCloseRef = useRef<(() => void) | null>(null);
  const setOpenSubmenu = useCallback((close: (() => void) | null) => {
    openSubmenuCloseRef.current = close;
  }, []);
  const closeOpenSubmenu = useCallback(() => {
    openSubmenuCloseRef.current?.();
  }, []);

  // a submenu registers with its parent while open, so a sibling item can close it
  useEffect(() => {
    if (!isSubmenu || !effectiveOpen) return;
    parentCtx?.setOpenSubmenu(closeSelf);
    return () => parentCtx?.setOpenSubmenu(null);
  }, [isSubmenu, effectiveOpen, parentCtx, closeSelf]);

  // Focus goes back to the trigger only if it was in the menu, so an action can move it on purpose.
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (prevOpenRef.current && !effectiveOpen && anchorRef.current) {
      const active = document.activeElement;
      const popup = contentRef.current;
      const focusLost = !active || active === document.body;
      if (focusLost || (popup && isInOverlayFamily(active, popup))) {
        anchorRef.current.focus(focusLost ? { preventScroll: true } : undefined);
      }
    }
    prevOpenRef.current = effectiveOpen;
  }, [effectiveOpen]);

  // ArrowUp on the closed trigger opens with focus on the LAST enabled item
  const focusLastOnOpenRef = useRef(false);
  // forgotten on every close, as the frame below may not have used it
  useEffect(() => {
    if (!effectiveOpen) focusLastOnOpenRef.current = false;
  }, [effectiveOpen]);

  // focus first (or last, when opened via ArrowUp) menu item on open
  useEffect(() => {
    if (!effectiveOpen || !contentEl) return;

    const raf = requestAnimationFrame(() => {
      // an item inside an inert subtree (a skeleton placeholder) takes no focus
      const items = Array.from(contentEl.querySelectorAll<HTMLElement>(
        '[data-menu-item]:not([data-disabled])'
      )).filter((item) => !item.closest('[inert]'));
      if (items.length === 0) return;
      const target = focusLastOnOpenRef.current ? items[items.length - 1] : items[0];
      focusLastOnOpenRef.current = false;
      target.focus();
    });

    return () => cancelAnimationFrame(raf);
  }, [effectiveOpen, contentEl]);

  // An item removed while focused leaves the focus on the body, so it goes to the item in its place.
  useEffect(() => {
    if (!effectiveOpen || !contentEl) return;
    const items = () => Array.from(contentEl.querySelectorAll<HTMLElement>(
      '[data-menu-item]:not([data-disabled])'
    )).filter((item) => !item.closest('[inert]'));
    let focused: { item: HTMLElement; index: number } | null = null;
    const onFocusIn = (event: FocusEvent) => {
      const item = (event.target as HTMLElement).closest<HTMLElement>('[data-menu-item]');
      const index = item ? items().indexOf(item) : -1;
      focused = item && index >= 0 ? { item, index } : null;
    };
    // a removed element may report a focusout with no next target; that one is kept
    const onFocusOut = (event: FocusEvent) => { if (event.relatedTarget) focused = null; };
    const observer = new MutationObserver((records) => {
      if (!focused) return;
      const list = items();
      if (focused.item.isConnected) {
        // keep the place of the focused item current as items come and go around it
        const index = list.indexOf(focused.item);
        if (index >= 0) focused.index = index;
        return;
      }
      const active = document.activeElement;
      const lost = focused;
      focused = null;
      if ((active && active !== document.body) || !contentEl.isConnected || list.length === 0) return;
      // the item now in the removed one's place: count the items before where the removed node was
      const record = records.find(r => Array.from(r.removedNodes).some(node => node === lost.item || node.contains(lost.item)));
      let place = lost.index;
      if (record?.target.isConnected) {
        const prev = record.previousSibling?.isConnected ? record.previousSibling : null;
        place = list.filter(item => prev
          ? prev === item || prev.contains(item) || !!(prev.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_PRECEDING)
          : !!(record.target.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_PRECEDING)).length;
      }
      list[Math.min(place, list.length - 1)].focus();
    });
    contentEl.addEventListener('focusin', onFocusIn);
    contentEl.addEventListener('focusout', onFocusOut);
    observer.observe(contentEl, { childList: true, subtree: true });
    if (document.activeElement && contentEl.contains(document.activeElement)) {
      onFocusIn({ target: document.activeElement } as unknown as FocusEvent);
    }
    return () => {
      contentEl.removeEventListener('focusin', onFocusIn);
      contentEl.removeEventListener('focusout', onFocusOut);
      observer.disconnect();
    };
  }, [effectiveOpen, contentEl]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const original = (trigger as React.ReactElement<Record<string, unknown>>).props?.onClick;
      if (typeof original === 'function') {
        (original as (e: React.MouseEvent) => void)(e);
      }
      // the app may have ignored an ArrowUp before this
      focusLastOnOpenRef.current = false;
      toggleMenu();
    },
    [trigger, toggleMenu]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const original = (trigger as React.ReactElement<Record<string, unknown>>).props?.onKeyDown;
      if (typeof original === 'function') {
        (original as (e: React.KeyboardEvent) => void)(e);
      }

      if (isSubmenu) {
        // the arrow toward the inline end opens a submenu, the other one closes it; other keys are the item's own
        const rtl = isRtl(e.currentTarget as Element);
        if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
          e.preventDefault();
          openMenu();
        } else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') && effectiveOpen) {
          e.preventDefault();
          closeSelf();
        }
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!disabled && !effectiveOpen) {
          focusLastOnOpenRef.current = e.key === 'ArrowUp';
        }
        openMenu();
      }
    },
    [trigger, openMenu, closeSelf, effectiveOpen, disabled, isSubmenu]
  );

  // hover opens a submenu (mouse parity with the keyboard ArrowRight)
  const handleTriggerMouseEnter = useCallback((e: React.MouseEvent) => {
    const original = (trigger as React.ReactElement<Record<string, unknown>>).props?.onMouseEnter;
    if (typeof original === 'function') {
      (original as (e: React.MouseEvent) => void)(e);
    }
    if (isSubmenu) openMenu();
  }, [trigger, isSubmenu, openMenu]);

  // The menu is named by its trigger unless the app names it; a trigger without an id gets one for this.
  const menuHasOwnName = Boolean(
    (popupProps as Record<string, unknown>)['aria-label'] || (popupProps as Record<string, unknown>)['aria-labelledby']
  );
  const menuName = useTriggerLabelId(
    anchorRef,
    (trigger as React.ReactElement<{ id?: string }>).props?.id,
    `${menuId}-trigger`,
    !menuHasOwnName,
  );

  // aria-haspopup and aria-expanded only where ARIA allows them; any other trigger gets aria-controls alone
  const triggerKind = useTriggerKind(anchorRef, trigger);
  useWarnNonButtonTrigger('Menu', anchorRef, triggerKind);
  const disclosureAria = takesExpandedState(triggerKind)
    ? { 'aria-haspopup': 'menu', 'aria-expanded': effectiveOpen }
    : {};

  // the app's own ref and aria-controls on the trigger are kept, which cloneElement would replace
  const triggerRef = useMergedRef(getElementRef<HTMLElement>(trigger), anchorRef);
  const ownControls = (trigger as React.ReactElement<{ 'aria-controls'?: string }>).props?.['aria-controls'];
  const triggerElement = cloneElement(trigger, {
    ref: triggerRef,
    ...disclosureAria,
    'aria-controls': joinIds(ownControls, effectiveOpen ? menuId : undefined),
    onClick: handleClick,
    onKeyDown: handleKeyDown,
    ...(isSubmenu
      ? {
          // a submenu's trigger is an item of the parent menu, which must stay open
          closeMenuOnClick: false,
          onMouseEnter: handleTriggerMouseEnter,
        }
      : {}),
  } as Record<string, unknown>);

  const theme = useTheme();
  const menuPopupTheme = theme?.menu.popup ?? defaultMenuPopupTheme;
  const menuDividerTheme = theme?.menu.divider ?? defaultMenuDividerTheme;

  // memoized so MenuItems don't re-render on every Menu render
  const ctx: MenuContextValue = useMemo(() => ({
    closeMenu,
    closeOnItemClick,
    loop,
    isSubmenu,
    closeSubmenu: isSubmenu ? closeSelf : undefined,
    setOpenSubmenu,
    closeOpenSubmenu,
    tabTargetFromTrigger,
  }), [closeMenu, closeOnItemClick, loop, isSubmenu, closeSelf, setOpenSubmenu, closeOpenSubmenu, tabTargetFromTrigger]);

  // a submenu opens on the inline-end side by default; the direction is read from its trigger when it opens
  const hasExplicitPlacement = ComponentKeys.placement.some(
    (k) => (popupProps as Record<string, unknown>)[k]
  );
  const [submenuRtl, setSubmenuRtl] = useState(false);
  useIsomorphicLayoutEffect(() => {
    if (isSubmenu && effectiveOpen) setSubmenuRtl(isRtl(anchorRef.current));
  }, [isSubmenu, effectiveOpen]);
  const submenuPlacementProps = isSubmenu && !hasExplicitPlacement
    ? (submenuRtl ? { placeLeftStart: true } : { placeRightStart: true })
    : {};

  // only an explicit size reaches the items; without one each part keeps its default
  const explicitSize = ComponentKeys.size.find(
    (k) => (popupProps as Record<string, unknown>)[k]
  );

  // memoized: a new object on every render would copy the theme again
  const childThemeDefaults = useMemo(() => {
    const childSizeDefaults = explicitSize ? { [explicitSize]: true } : undefined;
    return {
      popup: menuPopupTheme.defaults,
      divider: childSizeDefaults
        ? { ...menuDividerTheme.defaults, ...childSizeDefaults }
        : menuDividerTheme.defaults,
      ...(childSizeDefaults && {
        menu: {
          item: childSizeDefaults,
          label: childSizeDefaults,
        },
      }),
    };
  }, [menuPopupTheme, menuDividerTheme, explicitSize]);

  return (
    <MenuContext.Provider value={ctx}>
      {triggerElement}
      <ThemeProvider themeDefaults={childThemeDefaults}>
        <Popup
          ref={setContentNode}
          open={effectiveOpen}
          onClose={closeSelf}
          anchorRef={anchorRef}
          id={menuId}
          role="menu"
          aria-orientation="vertical"
          {...menuName}
          data-menu-dropdown=""
          transitionDuration={transitionDuration}
          {...submenuPlacementProps}
          {...popupProps}
        >
          {children}
        </Popup>
      </ThemeProvider>
    </MenuContext.Provider>
  );
}

Menu.displayName = 'Menu';
// a Tooltip around a Menu moves onto its trigger
registerTriggerSlot(Menu, 'trigger');
