import { forwardRef } from 'react';
import type { TrProps } from "./TrProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTrTheme } from "./defaultTrTheme";

export const Tr = forwardRef<HTMLTableRowElement, TrProps>(
  function Tr(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.tr ?? defaultTrTheme, props, ref);
  }
);

Tr.displayName = 'Tr';
