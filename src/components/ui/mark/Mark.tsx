import { forwardRef } from 'react';
import type { MarkProps } from "./MarkProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { useDisabledControl } from "../../utils/disabledLink";
import { defaultMarkTheme } from "./defaultMarkTheme";

export const Mark = forwardRef<HTMLElement, MarkProps>(
  function Mark(props, ref) {
    const theme = useTheme();
    // off, by the prop or a fieldset: its onClick is dropped, since it keeps the pointer
    const resolvedProps = useDisabledControl({ ...props }, !!props.disabled);
    return <ThemedComponent theme={theme?.mark ?? defaultMarkTheme} ref={ref} {...resolvedProps} />
  }
);

Mark.displayName = 'Mark';
