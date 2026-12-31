import { forwardRef } from 'react';
import type { BreadcrumbProps } from "./BreadcrumbProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { flattenChildren } from "../../utils/flattenChildren";
import { BreadcrumbItemContext } from "./BreadcrumbContext";
import { defaultBreadcrumbTheme } from "./defaultBreadcrumbTheme";
import { defaultBreadcrumbListTheme } from "./defaultBreadcrumbListTheme";

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(
  // filled, outline and ghost are deprecated and ignored: a trail has no variant
  function Breadcrumb({ separator, children, filled: _filled, outline: _outline, ghost: _ghost, ...props }, ref) {
    const theme = useTheme();
    const mainTheme = theme?.breadcrumb?.main ?? defaultBreadcrumbTheme;
    const listTheme = theme?.breadcrumb?.list ?? defaultBreadcrumbListTheme;

    // the first item has no separator, and the last is the current page unless another sets `current`
    const items = flattenChildren(children);
    const explicitCurrent = items.some(item => (item.props as { current?: unknown }).current !== undefined);

    return (
      <ThemedComponent ref={ref} theme={mainTheme} aria-label="Breadcrumb" {...props}>
        <ThemedComponent theme={listTheme}>
          {items.map((item, index) => (
            <BreadcrumbItemContext.Provider
              key={item.key}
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
