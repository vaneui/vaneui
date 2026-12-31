import { forwardRef } from 'react';
import type { TdProps } from "./TdProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTdTheme } from "./defaultTdTheme";

export const Td = forwardRef<HTMLTableCellElement, TdProps>(
  function Td(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.td ?? defaultTdTheme, props, ref);
  }
);

Td.displayName = 'Td';
