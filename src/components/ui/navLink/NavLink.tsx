import { forwardRef, Children, isValidElement } from 'react';
import type { NavLinkProps } from './NavLinkProps';
import { useTheme } from '../../themeContext';
import { ThemedComponent } from '../../themedComponent';
import { useDisabledControl } from '../../utils/disabledLink';
import { defaultNavLinkTheme } from './defaultNavLinkTheme';
import { defaultNavLinkLabelTheme } from './defaultNavLinkLabelTheme';

export const NavLink = forwardRef<HTMLElement, NavLinkProps>(
  function NavLink(props, ref) {
    const { active, children, ...rest } = props;
    const theme = useTheme();

    // disabled: a link loses its href, any other tag its onClick; a <fieldset disabled> stops only a <button>'s onClick
    const resolvedRest = useDisabledControl(rest, !!rest.disabled);
    // NavLink renders as <a> when it has an href, otherwise as <button> (see defaultNavLinkTheme).
    const rendersAsButton = !props.href;

    const mergedProps = {
      ...resolvedRest,
      // A <button> without a type submits the form around it.
      ...(rendersAsButton && (resolvedRest as { type?: string }).type === undefined
        ? { type: 'button' as const }
        : {}),
      'data-active': active || undefined,
      // aria-current="page" is for links only, so the <button> form leaves it out. The caller's own value wins.
      'aria-current': (resolvedRest as { 'aria-current'?: React.AriaAttributes['aria-current'] })['aria-current']
        ?? (active && !rendersAsButton ? ('page' as const) : undefined),
    };

    // From the first text to the last in one span, which can truncate; what is before and after stays outside.
    const items: React.ReactNode[] = [];
    Children.forEach(children, (child) => {
      if (child != null && child !== false && child !== true) items.push(child);
    });
    const isText = (child: React.ReactNode) => !isValidElement(child);
    const firstText = items.findIndex(isText);
    const lastText = items.length - 1 - [...items].reverse().findIndex(isText);
    const leading = firstText < 0 ? items : items.slice(0, firstText);
    const textParts = firstText < 0 ? [] : items.slice(firstText, lastText + 1);
    const trailing = firstText < 0 ? [] : items.slice(lastText + 1);

    return (
      <ThemedComponent ref={ref} theme={theme?.navLink.root ?? defaultNavLinkTheme} {...mergedProps}>
        {leading}
        {textParts.length > 0 && (
          <ThemedComponent theme={theme?.navLink.label ?? defaultNavLinkLabelTheme}>{textParts}</ThemedComponent>
        )}
        {trailing}
      </ThemedComponent>
    );
  }
);

NavLink.displayName = 'NavLink';
