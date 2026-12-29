import { forwardRef, type ReactNode } from 'react';
import type { LinkProps } from "./LinkProps";
import { useTheme } from "../../../themeContext";
import { ThemedComponent } from "../../../themedComponent";
import { resolveDisabledControl } from "../../../utils/disabledLink";
import { pickFirstTruthyKeyByCategory } from "../../../utils/componentUtils";
import { defaultLinkTheme } from "./defaultLinkTheme";

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  function Link(props, ref) {
    const { external, ...rest } = props;
    const theme = useTheme();

    const finalTarget = rest.target ?? (external ? '_blank' : undefined);
    const finalRel = rest.rel ?? (finalTarget === '_blank' ? 'noopener noreferrer' : undefined);

    const derivedProps = {
      ...rest,
      ...(finalTarget !== undefined && { target: finalTarget }),
      ...(finalRel !== undefined && { rel: finalRel }),
    };

    // a disabled <a> loses its href, or its onClick without one, and keeps its focus
    const resolvedProps = resolveDisabledControl(derivedProps, !!rest.disabled);

    // A new window needs a warning (WCAG 3.2.2): a hidden note, unless the app gives an aria-label.
    const opensNewWindow =
      finalTarget === '_blank' && !rest.disabled && !(rest as { 'aria-label'?: string })['aria-label'];
    const { children, ...linkProps } = resolvedProps as typeof resolvedProps & { children?: ReactNode };

    // an explicit size wins over the inheritSize default, unless inheritSize is also passed
    const explicitSize = pickFirstTruthyKeyByCategory(rest as Record<string, unknown>, {}, 'size');
    const sizeInjection = explicitSize && !rest.inheritSize ? { noInheritSize: true as const } : undefined;

    return (
      <ThemedComponent ref={ref} theme={theme?.link ?? defaultLinkTheme} {...sizeInjection} {...linkProps}>
        {children}
        {opensNewWindow && <span className="sr-only"> (opens in new window)</span>}
      </ThemedComponent>
    );
  }
);

Link.displayName = 'Link';
