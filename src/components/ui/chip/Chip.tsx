import { forwardRef } from 'react';
import type React from 'react';
import type { ChipProps } from "./ChipProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { composeEventHandlers } from "../../utils/composeEventHandlers";
import { useDisabledControl } from "../../utils/disabledLink";
import { focusRingProps } from "../../utils/focusRing";
import { givenTag } from "../../utils/givenTag";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultChipTheme } from "./defaultChipTheme";

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(
  function Chip(props, ref) {
    const chipTheme = useTheme()?.chip ?? defaultChipTheme;
    const tag = givenTag(props);
    // A focus ring only on a link, a button or a clickable chip, and none with noFocusVisible.
    const focusInjection = focusRingProps(chipTheme, props, !!props.href || !!props.onClick || tag === 'button');

    // A clickable <span> gets a role, a tab stop and Enter / Space; a disabled one keeps its focus.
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

    // disabled: a link loses its href, any other tag its onClick; a <fieldset disabled> stops only a <button>'s onClick
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);

    return (
      <ThemedComponent theme={chipTheme} ref={ref} {...focusInjection} {...resolvedProps} {...spanButtonProps}>
        {/* text gets a span of its own, so the stylesheet can center it by the capital height */}
        {wrapTextRuns(resolvedProps.children)}
      </ThemedComponent>
    );
  }
);

Chip.displayName = 'Chip';
