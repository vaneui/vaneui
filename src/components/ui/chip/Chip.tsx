import { forwardRef } from 'react';
import type React from 'react';
import type { ChipProps } from "./ChipProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { composeEventHandlers } from "../../utils/composeEventHandlers";
import { useDisabledControl } from "../../utils/disabledLink";
import { givenTag } from "../../utils/givenTag";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultChipTheme } from "./defaultChipTheme";

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(
  function Chip(props, ref) {
    const theme = useTheme();
    const tag = givenTag(props);
    // Focus ring only when the chip is interactive (a link, a button or clickable); skip when
    // user opts out with noFocusVisible (otherwise both end up in props and
    // first-in-enum focusVisible wins).
    const interactive = props.href || props.onClick || tag === 'button';
    const focusInjection = interactive && !props.noFocusVisible ? { focusVisible: true as const } : undefined;

    // A clickable chip with no href or `as` stays a <span>, which the keyboard can't reach on its own,
    // so it takes button semantics: a role, a tab stop, and Enter / Space activation. A disabled one
    // stays focusable with aria-disabled (the same pattern as a disabled link) but doesn't activate.
    const isSpanButton = !!props.onClick && !props.href && (tag === undefined || tag === 'span');
    const spanButtonProps = isSpanButton ? {
      role: props.role ?? 'button',
      tabIndex: props.tabIndex ?? 0,
      'aria-disabled': props['aria-disabled'] ?? (props.disabled || undefined),
      onKeyDown: composeEventHandlers(props.onKeyDown, (event: React.KeyboardEvent<HTMLSpanElement>) => {
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (event.key === ' ') event.preventDefault(); // no page scroll; Space activates on keyup, like a button
        if (event.key === 'Enter' && !props.disabled) {
          event.preventDefault();
          event.currentTarget.click();
        }
      }),
      onKeyUp: composeEventHandlers(props.onKeyUp, (event: React.KeyboardEvent<HTMLSpanElement>) => {
        if (event.defaultPrevented || event.target !== event.currentTarget) return;
        if (event.key === ' ' && !props.disabled) event.currentTarget.click();
      }),
    } : undefined;

    // disabled + href: a placeholder link (no href, aria-disabled, still focusable, activation
    // blocked), as Button and Link render it. A disabled chip keeps the pointer (the not-allowed
    // cursor, a Tooltip around it), so one of any other tag (the clickable span, a div, a component
    // passed as `as`) drops its onClick. `interactive` and `isSpanButton` above read the original
    // props, so the placeholder keeps its focus ring and a disabled clickable span keeps its role.
    // A <fieldset disabled> around a chip rendered as a <button> holds back its onClick too.
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);

    return (
      <ThemedComponent theme={theme?.chip ?? defaultChipTheme} ref={ref} {...focusInjection} {...resolvedProps} {...spanButtonProps}>
        {/* text gets a span of its own, so the stylesheet can center it by the capital height */}
        {wrapTextRuns(resolvedProps.children)}
      </ThemedComponent>
    );
  }
);

Chip.displayName = 'Chip';
