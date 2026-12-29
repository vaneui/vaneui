import { forwardRef } from 'react';
import type { KbdProps } from "./KbdProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultKbdTheme } from "./defaultKbdTheme";

export const Kbd = forwardRef<HTMLElement, KbdProps>(
  function Kbd(props, ref) {
    const theme = useTheme();
    // disabled: no onClick, as it keeps the pointer; a <fieldset disabled> stops only a <button>'s onClick
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.kbd ?? defaultKbdTheme} ref={ref} {...resolvedProps} />
  }
);

Kbd.displayName = 'Kbd';
