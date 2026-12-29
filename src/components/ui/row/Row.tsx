import { forwardRef } from 'react';
import type { RowProps } from "./RowProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultRowTheme } from "./defaultRowTheme";

export const Row = forwardRef<HTMLDivElement, RowProps>(
  function Row(props, ref) {
    const theme = useTheme();
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    return <ThemedComponent theme={theme?.row ?? defaultRowTheme} ref={ref} {...focusInjection} {...props} />
  }
);

Row.displayName = 'Row';
