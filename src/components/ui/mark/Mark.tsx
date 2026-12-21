import { forwardRef } from 'react';
import type { MarkProps } from "./MarkProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultMarkTheme } from "./defaultMarkTheme";

export const Mark = forwardRef<HTMLElement, MarkProps>(
  function Mark(props, ref) {
    const theme = useTheme();
    // a disabled one keeps the pointer (the not-allowed cursor, a Tooltip around it), so its own
    // onClick is dropped (a <mark> has no native disabled state); a <fieldset disabled> around one
    // rendered as a <button> holds back its onClick too
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.mark ?? defaultMarkTheme} ref={ref} {...resolvedProps} />
  }
);

Mark.displayName = 'Mark';
