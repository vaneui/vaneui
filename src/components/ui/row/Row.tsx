import { forwardRef } from 'react';
import type { RowProps } from "./RowProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { focusRingProps } from "../../utils/focusRing";
import { defaultRowTheme } from "./defaultRowTheme";

export const Row = forwardRef<HTMLDivElement, RowProps>(
  function Row(props, ref) {
    const rowTheme = useTheme()?.row ?? defaultRowTheme;
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = focusRingProps(rowTheme, props, !!props.href);
    return <ThemedComponent theme={rowTheme} ref={ref} {...focusInjection} {...props} />
  }
);

Row.displayName = 'Row';
