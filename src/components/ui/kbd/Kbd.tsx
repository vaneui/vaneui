import { forwardRef } from 'react';
import type { KbdProps } from "./KbdProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultKbdTheme } from "./defaultKbdTheme";

export const Kbd = forwardRef<HTMLElement, KbdProps>(
  function Kbd(props, ref) {
    const theme = useTheme();
    // off, by the prop or a fieldset: its onClick is dropped, since it keeps the pointer
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.kbd ?? defaultKbdTheme} ref={ref} {...resolvedProps} />
  }
);

Kbd.displayName = 'Kbd';
