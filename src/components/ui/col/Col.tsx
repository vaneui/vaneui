import { forwardRef } from 'react';
import type { ColProps } from "./ColProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultColTheme } from "./defaultColTheme";

export const Col = forwardRef<HTMLDivElement, ColProps>(
  function Col(props, ref) {
    const theme = useTheme();
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    return <ThemedComponent theme={theme?.col ?? defaultColTheme} ref={ref} {...focusInjection} {...props} />
  }
);

Col.displayName = 'Col';
