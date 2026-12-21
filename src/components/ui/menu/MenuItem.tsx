import { forwardRef, useCallback, useMemo } from 'react';
import type { MenuItemProps } from './MenuItemProps';
import { useTheme } from '../../themeContext';
import { ThemedComponent } from '../../themedComponent';
import { useMenuContext } from './MenuContext';
import { createScopedKeydownHandler } from '../../utils/scopedKeydownHandler';
import { wrapTextRuns } from '../../utils/textRuns';
import { cancelIfDisabled } from '../../utils/disabledLink';
import { defaultMenuItemTheme } from './defaultMenuItemTheme';
import { isRtl } from '../../utils/direction';

// Roving tabindex: the item focused last is its menu's one tab stop and every other item stays at -1.
// Focus still moves with the arrow keys; the tab stop is there so that a menu long enough to scroll
// holds a tabbable element inside its scroll box. It is kept on the elements themselves, per menu
// element: a submenu's trigger is an item of the parent menu, and moving focus should not re-render items.
const menuTabStops = new WeakMap<Element, HTMLElement>();

export const MenuItem = forwardRef<HTMLElement, MenuItemProps>(
  function MenuItem(props, ref) {
    const { closeMenuOnClick, ...rest } = props;
    const theme = useTheme();
    const ctx = useMenuContext();

    const shouldClose = closeMenuOnClick ?? ctx?.closeOnItemClick ?? true;
    const loop = ctx?.loop ?? true;
    const disabled = props.disabled;

    const handleFocus = useCallback(
      (e: React.FocusEvent<HTMLElement>) => {
        const item = e.currentTarget;
        const menu = item.closest('[data-menu-dropdown]');
        if (menu) {
          const previous = menuTabStops.get(menu);
          if (previous && previous !== item) previous.tabIndex = -1;
          item.tabIndex = 0;
          menuTabStops.set(menu, item);
        }
        const origFocus = rest.onFocus;
        if (typeof origFocus === 'function') {
          (origFocus as (e: React.FocusEvent<HTMLButtonElement>) => void)(e as React.FocusEvent<HTMLButtonElement>);
        }
      },
      [rest.onFocus]
    );

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        // off by its prop, or by a <fieldset disabled> around a menu rendered in place
        if (cancelIfDisabled(e, disabled)) return;
        const origClick = rest.onClick;
        if (typeof origClick === 'function') {
          (origClick as (e: React.MouseEvent<HTMLButtonElement>) => void)(e as React.MouseEvent<HTMLButtonElement>);
        }
        if (shouldClose) {
          ctx?.closeMenu();
        }
      },
      [disabled, rest.onClick, shouldClose, ctx]
    );

    const handleKeyDown = useMemo(() => createScopedKeydownHandler({
      parentSelector: '[data-menu-dropdown]',
      siblingSelector: '[data-menu-item]:not([data-disabled])',
      loop,
      orientation: 'vertical',
      onKeyDown: (event) => {
        const origKeyDown = rest.onKeyDown;
        if (typeof origKeyDown === 'function') {
          (origKeyDown as (e: React.KeyboardEvent<HTMLButtonElement>) => void)(event as React.KeyboardEvent<HTMLButtonElement>);
        }

        // Enter on a link is left to the browser: its own click carries the modifier keys, so
        // Ctrl/Cmd+Enter opens the page in a new tab and Shift+Enter in a new window, as on any
        // link (the click still runs onClick, which closes the menu). A click made here had none.
        const nativeLink = event.key === 'Enter' && !disabled
          && event.currentTarget instanceof HTMLAnchorElement && event.currentTarget.hasAttribute('href');
        if ((event.key === 'Enter' || event.key === ' ') && !nativeLink) {
          event.preventDefault();
          if (!disabled) {
            event.currentTarget.click();
          }
        }

        // The arrow toward the inline start (ArrowLeft, or ArrowRight in a right-to-left page)
        // inside a submenu closes just that submenu and returns focus to its trigger (APG
        // submenu pattern); a no-op in a root menu.
        if (ctx?.isSubmenu && ctx.closeSubmenu
          && event.key === (isRtl(event.currentTarget as Element) ? 'ArrowRight' : 'ArrowLeft')) {
          event.preventDefault();
          ctx.closeSubmenu();
        }

        // Tab closes the menu and goes on from its trigger, to the stop after it (Shift+Tab: the
        // one before), moved here rather than left to the browser (see tabTargetFromTrigger)
        if (event.key === 'Tab' && ctx) {
          const target = ctx.tabTargetFromTrigger(event.shiftKey);
          ctx.closeMenu();
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }
      },
    }), [loop, rest.onKeyDown, disabled, ctx]);

    // prevent mousedown from stealing focus — items manage focus via keyboard
    const handleMouseDown = useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        e.preventDefault();
        const origMouseDown = rest.onMouseDown;
        if (typeof origMouseDown === 'function') {
          (origMouseDown as (e: React.MouseEvent<HTMLButtonElement>) => void)(e as React.MouseEvent<HTMLButtonElement>);
        }
      },
      [rest.onMouseDown]
    );

    const handleMouseEnter = useCallback(
      (e: React.MouseEvent<HTMLElement>) => {
        if (!disabled) {
          // no scrolling: in a menu that scrolls, an item half out of view would slide under the pointer
          e.currentTarget.focus({ preventScroll: true });
        }
        // a submenu left open by a sibling closes; a submenu trigger reopens its own below
        ctx?.closeOpenSubmenu();
        // forward to a composed handler (e.g. a submenu trigger opening on hover)
        const origMouseEnter = rest.onMouseEnter;
        if (typeof origMouseEnter === 'function') {
          (origMouseEnter as (e: React.MouseEvent<HTMLButtonElement>) => void)(e as React.MouseEvent<HTMLButtonElement>);
        }
      },
      [disabled, rest.onMouseEnter, ctx]
    );

    const mergedProps = {
      ...rest,
      // menuitemcheckbox / menuitemradio (with aria-checked) are the checkable forms, so a passed role wins
      role: rest.role ?? 'menuitem',
      // every item starts out of the tab order; handleFocus moves the one tab stop
      tabIndex: -1,
      'data-menu-item': '',
      'aria-disabled': disabled || undefined,
      // a disabled link renders without its href, as a Button or NavLink does: the pointer reaches
      // it (it shows the not-allowed cursor), and no click, middle click or Enter can follow it
      ...(disabled && rest.href ? { href: undefined, tag: 'a' as const } : {}),
      onClick: handleClick,
      onFocus: handleFocus,
      onKeyDown: handleKeyDown,
      onMouseDown: handleMouseDown,
      onMouseEnter: handleMouseEnter,
    };

    return (
      <ThemedComponent
        ref={ref}
        theme={theme?.menu.item ?? defaultMenuItemTheme}
        {...mergedProps}
      >
        {/* text gets a span of its own, so the stylesheet can center it by the capital height */}
        {wrapTextRuns(rest.children)}
      </ThemedComponent>
    );
  }
);

MenuItem.displayName = 'MenuItem';
