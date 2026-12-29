import { forwardRef } from 'react';
import type { CodeProps } from "./CodeProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultCodeTheme } from "./defaultCodeTheme";

export const Code = forwardRef<HTMLElement, CodeProps>(
  function Code(props, ref) {
    const theme = useTheme();
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    // off, by the prop or a fieldset: a link loses its href, any other tag its onClick
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.code ?? defaultCodeTheme} ref={ref} {...focusInjection} {...resolvedProps} />
  }
);

Code.displayName = 'Code';
