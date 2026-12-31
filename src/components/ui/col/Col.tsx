import { forwardRef } from 'react';
import type { ColProps } from "./ColProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { focusRingProps } from "../../utils/focusRing";
import { defaultColTheme } from "./defaultColTheme";

export const Col = forwardRef<HTMLDivElement, ColProps>(
  function Col(props, ref) {
    const colTheme = useTheme()?.col ?? defaultColTheme;
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = focusRingProps(colTheme, props, !!props.href);
    return <ThemedComponent theme={colTheme} ref={ref} {...focusInjection} {...props} />
  }
);

Col.displayName = 'Col';
