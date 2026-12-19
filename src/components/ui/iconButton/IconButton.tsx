import { forwardRef, useEffect } from 'react';
import type { IconButtonProps } from "./IconButtonProps";
import { useTheme } from "../../themeContext";
import { ThemedComponent } from "../../themedComponent";
import { resolveDisabledLink } from "../../utils/disabledLink";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { wrapTextRuns } from "../../utils/textRuns";
// file path, not the barrel: the barrel would pull the whole ui index into this module
import { Spinner } from "../spinner/Spinner";
import { defaultIconButtonTheme } from "./defaultIconButtonTheme";
import { defaultButtonSpinnerTheme } from "../button/defaultButtonSpinnerTheme";

/** Icon-only square button. Pass aria-label/aria-labelledby/title for an accessible name (dev warns if none). */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(props, ref) {
    const { loading, ...rest } = props;
    const theme = useTheme();
    const iconButtonTheme = theme?.iconButton ?? defaultIconButtonTheme;
    // IconButton shares Button's spinner sub-theme by design
    const spinnerTheme = theme?.button.spinner ?? defaultButtonSpinnerTheme;

    // dev-only: an icon-only button without aria-label/aria-labelledby/title
    // has no accessible name, so screen readers announce nothing
    const hasAccessibleName = Boolean(rest['aria-label'] || rest['aria-labelledby'] || rest.title);
    useEffect(() => {
      if (process.env.NODE_ENV !== 'production' && !hasAccessibleName) {
        console.warn(
          'VaneUI: IconButton has no accessible name — pass aria-label, aria-labelledby, or title so screen readers can announce it.'
        );
      }
    }, [hasAccessibleName]);

    const isDisabled = rest.disabled || loading;
    const resolvedProps = resolveDisabledLink(rest, !!isDisabled);
    // the pointer reaches a disabled one, to show the not-allowed cursor: one rendered with a tag
    // that cannot be disabled natively runs no click either (a link's click is cancelled above)
    const clickProps = isDisabled && !rest.href ? { onClick: undefined } : undefined;
    // a letter or symbol used as the icon gets a span, so the stylesheet can center it by the capital height
    const label = wrapTextRuns(resolvedProps.children);

    // The children keep their place in both states, so flipping `loading` neither remounts them nor
    // resets their state. While loading they turn transparent (rules.css) under the spinner, which
    // keeps the button's size, layout and accessible name.
    const loadingProps = loading
      ? { disabled: true as const, 'data-loading': 'true', 'aria-busy': true as const }
      : undefined;
    // the Spinner would otherwise fall back to its own md default
    const size = loading
      ? pickFirstTruthyKeyByCategory(
        resolvedProps as unknown as Record<string, unknown>,
        iconButtonTheme.defaults as unknown as Record<string, unknown>,
        'size'
      )
      : undefined;

    return (
      <ThemedComponent ref={ref} theme={iconButtonTheme} {...resolvedProps} {...clickProps} {...loadingProps}>
        {label}
        {loading && (
          <ThemedComponent theme={spinnerTheme} aria-hidden="true">
            {/* decorative spinner — aria-busy on the button already conveys the loading state */}
            <Spinner role={undefined} {...(size ? { [size]: true } : {})} />
          </ThemedComponent>
        )}
      </ThemedComponent>
    );
  }
);

IconButton.displayName = 'IconButton';
