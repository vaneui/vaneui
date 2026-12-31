import { forwardRef } from 'react';
import type { TableProps } from "./TableProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTableTheme } from "./defaultTableTheme";

export const Table = forwardRef<HTMLTableElement, TableProps>(
  function Table(props, ref) {
    const theme = useTheme();
    const tableTheme = theme?.table.main ?? defaultTableTheme;
    return themedElement(tableTheme, props, ref);
  }
);

Table.displayName = 'Table';
