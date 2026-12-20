import { forwardRef } from 'react';
import type { KbdProps } from "./KbdProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultKbdTheme } from "./defaultKbdTheme";

export const Kbd = forwardRef<HTMLElement, KbdProps>(
  function Kbd(props, ref) {
    const theme = useTheme();
    // a disabled one keeps the pointer (the not-allowed cursor, a Tooltip around it), so its own
    // onClick is dropped (a <kbd> has no native disabled state); a <fieldset disabled> around one
    // rendered as a <button> holds back its onClick too
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.kbd ?? defaultKbdTheme} ref={ref} {...resolvedProps} />
  }
);

Kbd.displayName = 'Kbd';
