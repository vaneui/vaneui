import { forwardRef } from 'react';
import type { CodeProps } from "./CodeProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultCodeTheme } from "./defaultCodeTheme";

export const Code = forwardRef<HTMLElement, CodeProps>(
  function Code(props, ref) {
    const theme = useTheme();
    // Focus ring only when href turns the rendered tag into <a>; skip when
    // user opts out with noFocusVisible.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    // disabled + href: a placeholder link (no href, aria-disabled, still focusable, activation
    // blocked), as Button and Link render it; disabled with any other tag, no onClick (it keeps
    // the pointer, for the not-allowed cursor and a Tooltip); a <fieldset disabled> around one
    // rendered as a <button> holds back its onClick too
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.code ?? defaultCodeTheme} ref={ref} {...focusInjection} {...resolvedProps} />
  }
);

Code.displayName = 'Code';
