import { forwardRef } from 'react';
import type { RowProps } from "./RowProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultRowTheme } from "./defaultRowTheme";

export const Row = forwardRef<HTMLDivElement, RowProps>(
  function Row(props, ref) {
    const theme = useTheme();
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    return themedElement(theme?.row ?? defaultRowTheme, { ...focusInjection, ...props }, ref);
  }
);

Row.displayName = 'Row';
