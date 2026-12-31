import { forwardRef, useCallback, useMemo } from 'react';
import type { MenuItemProps } from './MenuItemProps';
import { useTheme } from '../../themeContext';
import { ThemedComponent } from '../../themedComponent';
import { useMenuContext } from './MenuContext';
import { createScopedKeydownHandler } from '../../utils/scopedKeydownHandler';
import { wrapTextRuns } from '../../utils/textRuns';
import { cancelIfDisabled } from '../../utils/disabledLink';
import { givenTag } from '../../utils/givenTag';
import { defaultMenuItemTheme } from './defaultMenuItemTheme';
import { isRtl } from '../../utils/direction';

// The item focused last is the menu's one tab stop. Kept outside React, so moving focus renders nothing.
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
      onKeyDown: (event) => {
        const origKeyDown = rest.onKeyDown;
        if (typeof origKeyDown === 'function') {
          (origKeyDown as (e: React.KeyboardEvent<HTMLButtonElement>) => void)(event as React.KeyboardEvent<HTMLButtonElement>);
        }

        // The browser's own click carries Ctrl, Cmd or Shift, so a link can open in a new tab.
        const nativeLink = event.key === 'Enter' && !disabled
          && event.currentTarget instanceof HTMLAnchorElement && event.currentTarget.hasAttribute('href');
        if ((event.key === 'Enter' || event.key === ' ') && !nativeLink) {
          event.preventDefault();
          if (!disabled) {
            event.currentTarget.click();
          }
        }

        // In a submenu the arrow toward the inline start closes it and returns the focus to its trigger.
        if (ctx?.isSubmenu && ctx.closeSubmenu
          && event.key === (isRtl(event.currentTarget as Element) ? 'ArrowRight' : 'ArrowLeft')) {
          event.preventDefault();
          ctx.closeSubmenu();
        }

        // Tab closes the menu and goes on from its trigger (see tabTargetFromTrigger)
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

    // A <button> without a type submits the form around it.
    const isUntypedButton = !rest.href && (givenTag(rest) ?? 'button') === 'button' && rest.type === undefined;

    const mergedProps = {
      ...rest,
      ...(isUntypedButton ? { type: 'button' as const } : {}),
      // menuitemcheckbox / menuitemradio (with aria-checked) are the checkable forms, so a passed role wins
      role: rest.role ?? 'menuitem',
      // every item starts out of the tab order; handleFocus moves the one tab stop
      tabIndex: -1,
      'data-menu-item': '',
      'aria-disabled': disabled || undefined,
      // a disabled link has no href, so no click, middle click or Enter can follow it
      ...(disabled && rest.href ? { href: undefined, as: 'a' as const } : {}),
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
