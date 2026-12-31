import { forwardRef } from 'react';
import type { TfootProps } from "./TfootProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTfootTheme } from "./defaultTfootTheme";

export const Tfoot = forwardRef<HTMLTableSectionElement, TfootProps>(
  function Tfoot(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.tfoot ?? defaultTfootTheme, props, ref);
  }
);

Tfoot.displayName = 'Tfoot';
