import { forwardRef } from 'react';
import type { CodeProps } from "./CodeProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { focusRingProps } from "../../utils/focusRing";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultCodeTheme } from "./defaultCodeTheme";

export const Code = forwardRef<HTMLElement, CodeProps>(
  function Code(props, ref) {
    const codeTheme = useTheme()?.code ?? defaultCodeTheme;
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = focusRingProps(codeTheme, props, !!props.href);
    // disabled: a link loses its href, any other tag its onClick; a <fieldset disabled> stops only a <button>'s onClick
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={codeTheme} ref={ref} {...focusInjection} {...resolvedProps} />
  }
);

Code.displayName = 'Code';
