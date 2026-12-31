import { forwardRef } from 'react';
import type { ThProps } from "./ThProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultThTheme } from "./defaultThTheme";

export const Th = forwardRef<HTMLTableCellElement, ThProps>(
  function Th(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.th ?? defaultThTheme, props, ref);
  }
);

Th.displayName = 'Th';
