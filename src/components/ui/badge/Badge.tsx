import { forwardRef } from 'react';
import type { BadgeProps } from "./BadgeProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { focusRingProps } from "../../utils/focusRing";
import { useDisabledControl } from "../../utils/disabledLink";
import { wrapTextRuns } from "../../utils/textRuns";
import { defaultBadgeTheme } from "./defaultBadgeTheme";

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  function Badge(props, ref) {
    const badgeTheme = useTheme()?.badge ?? defaultBadgeTheme;
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = focusRingProps(badgeTheme, props, !!props.href);
    // disabled: a link loses its href, any other tag its onClick; a <fieldset disabled> stops only a <button>'s onClick
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    // a dot with no text is a picture of a status: with a label, it is announced as one
    const dotOnly = props.dot && (props.children === undefined || props.children === null || props.children === false || props.children === '');
    const dotRole = dotOnly && !props.role && (props['aria-label'] || props['aria-labelledby'])
      ? { role: 'img' as const } : undefined;
    return (
      <ThemedComponent theme={badgeTheme} ref={ref} {...focusInjection} {...dotRole} {...resolvedProps}>
        {/* text gets a span of its own, so the stylesheet can center it by the capital height */}
        {wrapTextRuns(resolvedProps.children)}
      </ThemedComponent>
    );
  }
);

Badge.displayName = 'Badge';
