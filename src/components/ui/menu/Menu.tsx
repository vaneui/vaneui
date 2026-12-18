import React, { useRef, useState, useCallback, useId, useEffect, useMemo, cloneElement } from 'react';
import type { MenuProps } from './MenuProps';
import { MenuContext, useMenuContext, type MenuContextValue } from './MenuContext';
import { useControllableState } from '../../utils/controllableState';
import { Popup } from '../popup/Popup';
import { useTheme } from '../../themeContext';
// Menu renders a nested ThemeProvider to push its sub-theme defaults onto
// Popup/Divider children — this is a deliberate opt-in to the full theme
// registry (ThemeProvider imports defaultTheme as its merge base)
import { ThemeProvider } from '../../ThemeProvider';
import { defaultMenuPopupTheme } from './defaultMenuPopupTheme';
import { defaultMenuDividerTheme } from '../divider/defaultMenuDividerTheme';
import { ComponentKeys } from '../props';
import { composeRefs, getElementRef } from '../../utils/composeRefs';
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
  // an id passed to the Menu is the popup's id (it is spread onto the Popup), so the trigger's
  // aria-controls has to point at it too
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

  // close only this menu level — used for dismissal (ArrowLeft / click-outside, and
  // Escape through the popup's escape-stack entry, so only the topmost layer closes).
  // In a submenu, focus returns to its trigger via the return-focus effect below.
  const closeSelf = useCallback(() => {
    setOpen(false);
    onCloseRef.current?.();
  }, [setOpen]);

  // Disabling an open menu closes it: masking it while disabled left `open` set, and the menu
  // came back by itself when re-enabled. A controlled menu with no handler keeps the state its owner set.
  const canReportClose = openProp === undefined || !!onOpenChange || !!onCloseProp;
  useEffect(() => {
    if (disabled && open && canReportClose) closeSelf();
  }, [disabled, open, canReportClose, closeSelf]);

  // selecting a leaf item closes this level and, for a submenu, bubbles up so
  // the whole tree closes
  const closeMenu = useCallback(() => {
    closeSelf();
    if (isSubmenu) parentCtx?.closeMenu();
  }, [closeSelf, isSubmenu, parentCtx]);

  const openMenu = useCallback(() => {
    if (!disabled) setOpen(true);
  }, [setOpen, disabled]);

  const toggleMenu = useCallback(() => {
    if (effectiveOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }, [effectiveOpen, closeMenu, openMenu]);

  // Tab in the menu closes the whole tree and moves focus one stop on from the root trigger. The
  // library moves it: the browser's own Tab starts from the item while the menu is still open, and
  // engines differ on where it goes from there (Firefox stayed on the trigger).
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

  // Return focus to the trigger when the menu closes, if focus is still in the menu or went down
  // with it. An item's action may have moved focus on purpose (a rename field it showed), and a
  // press outside moves it where the user pressed. Focus that had dropped to the body (a press on
  // something that takes no focus) goes back without scrolling the page to the trigger.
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

  // An item can leave the menu while it has focus (an action that removes its own row, with
  // closeOnItemClick off). Focus then dropped to the body, where the arrow keys reach no item
  // while the menu stays open: it moves to the item that took the removed one's place, or to the
  // new last item. Focus that something else took (a field the action showed) stays there.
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
      // the item that now stands where the removed one stood: count the items before the place
      // the removed node left (its previous sibling, else its parent's start)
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
        // submenu trigger: the arrow toward the inline end opens (the open effect focuses the
        // first item; ArrowRight, or ArrowLeft in a right-to-left page), the other arrow closes
        // just this submenu. ArrowUp/Down and Enter/Space are left to the trigger MenuItem's own
        // handler (parent navigation + click-to-open).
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
  const handleTriggerMouseEnter = useCallback(() => {
    if (isSubmenu) openMenu();
  }, [isSubmenu, openMenu]);

  // The menu takes its accessible name from the trigger, unless the consumer named it. The trigger
  // gets an id only for this reference, and only when it has none of its own; a field trigger lends
  // its label instead.
  const menuHasOwnName = Boolean(
    (popupProps as Record<string, unknown>)['aria-label'] || (popupProps as Record<string, unknown>)['aria-labelledby']
  );
  const menuName = useTriggerLabelId(
    anchorRef,
    (trigger as React.ReactElement<{ id?: string }>).props?.id,
    `${menuId}-trigger`,
    !menuHasOwnName,
  );

  // aria-haspopup and aria-expanded only on an element that takes them: a button, a link, a menu
  // item (a submenu) or a combobox. On a span, a div, an image or a text field they are not allowed,
  // so such a trigger keeps aria-controls alone (and a development warning says to use a button).
  const triggerKind = useTriggerKind(anchorRef, trigger);
  useWarnNonButtonTrigger('Menu', anchorRef, triggerKind);
  const disclosureAria = takesExpandedState(triggerKind)
    ? { 'aria-haspopup': 'menu', 'aria-expanded': effectiveOpen }
    : {};

  // compose with the trigger's own ref — cloneElement would silently
  // replace a ref the consumer attached to their trigger element
  const triggerElement = cloneElement(trigger, {
    ref: composeRefs(getElementRef(trigger), anchorRef),
    ...disclosureAria,
    'aria-controls': effectiveOpen ? menuId : undefined,
    onClick: handleClick,
    onKeyDown: handleKeyDown,
    ...(isSubmenu
      ? {
          // the submenu trigger is itself an item of the parent menu, so
          // activating it must NOT close the parent; hovering it opens the submenu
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

  // a submenu defaults to opening on the inline-end side (flips if no room): the right, or the
  // left in a right-to-left page. The direction is read from the trigger when the submenu opens.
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

  // explicit size on Menu propagates to MenuItem / MenuLabel / Divider; no explicit size keeps each sub-component's default
  const explicitSize = ComponentKeys.size.find(
    (k) => (popupProps as Record<string, unknown>)[k]
  );

  // memoized so the nested ThemeProvider's memo stays valid across
  // re-renders (open/close toggles) — an inline literal here would re-clone
  // the theme tree on every Menu render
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
