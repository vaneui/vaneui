import { forwardRef } from 'react';
import type { MarkProps } from "./MarkProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { resolveDisabledControl } from "../../utils/disabledLink";
import { defaultMarkTheme } from "./defaultMarkTheme";

export const Mark = forwardRef<HTMLElement, MarkProps>(
  function Mark(props, ref) {
    const theme = useTheme();
    // a disabled one keeps the pointer (the not-allowed cursor, a Tooltip around it), so its own
    // onClick is dropped (a <mark> has no native disabled state)
    const resolvedProps = resolveDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.mark ?? defaultMarkTheme} ref={ref} {...resolvedProps} />
  }
);

Mark.displayName = 'Mark';
