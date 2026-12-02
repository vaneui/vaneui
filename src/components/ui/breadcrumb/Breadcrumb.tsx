import { Children, Fragment, forwardRef, isValidElement } from 'react';
import type React from 'react';
import type { BreadcrumbProps } from "./BreadcrumbProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { BreadcrumbItemContext } from "./BreadcrumbContext";
import { defaultBreadcrumbTheme } from "./defaultBreadcrumbTheme";
import { defaultBreadcrumbListTheme } from "./defaultBreadcrumbListTheme";

// The items of the trail, with the items inside Fragments (a conditional group of crumbs) taken
// out of them, so each one gets its own place. Children.toArray does not flatten Fragments; the
// key of a Fragment prefixes the keys of its items, so two Fragments cannot give the same key.
const trailItems = (nodes: React.ReactNode, prefix = ''): { key: string; item: React.ReactElement }[] =>
  Children.toArray(nodes).flatMap((child, index) => {
    if (!isValidElement(child)) return [];
    const key = `${prefix}${child.key ?? index}`;
    if (child.type === Fragment) {
      return trailItems((child.props as { children?: React.ReactNode }).children, `${key}/`);
    }
    return [{ key, item: child }];
  });

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  // filled, outline and ghost are deprecated and ignored: a trail has no variant
  function Breadcrumb({ separator, children, filled: _filled, outline: _outline, ghost: _ghost, ...props }, ref) {
    const theme = useTheme();
    const mainTheme = theme?.breadcrumb?.main ?? defaultBreadcrumbTheme;
    const listTheme = theme?.breadcrumb?.list ?? defaultBreadcrumbListTheme;

    // each item learns its place in the trail: the first has no separator before it, and the
    // last is the current page unless some item sets `current` itself
    const items = trailItems(children);
    const explicitCurrent = items.some(({ item }) => (item.props as { current?: unknown }).current !== undefined);

    return (
      <ThemedComponent ref={ref} theme={mainTheme} aria-label="Breadcrumb" {...props}>
        <ThemedComponent theme={listTheme}>
          {items.map(({ key, item }, index) => (
            <BreadcrumbItemContext.Provider
              key={key}
              value={{ index, last: index === items.length - 1, explicitCurrent, separator }}
            >
              {item}
            </BreadcrumbItemContext.Provider>
          ))}
        </ThemedComponent>
      </ThemedComponent>
    );
  }
);

Breadcrumb.displayName = 'Breadcrumb';
