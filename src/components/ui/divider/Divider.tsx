import { forwardRef } from 'react';
import type { DividerProps } from "./DividerProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultDividerTheme } from "./defaultDividerTheme";

export const Divider = forwardRef<HTMLDivElement, DividerProps>(
  function Divider(props, ref) {
    const theme = useTheme();
    const ariaOrientation = props.vertical ? 'vertical' as const : 'horizontal' as const;
    return themedElement(
      theme?.divider ?? defaultDividerTheme,
      { role: 'separator', 'aria-orientation': ariaOrientation, ...props },
      ref
    );
  }
);

Divider.displayName = 'Divider';
