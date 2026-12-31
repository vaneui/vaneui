import { forwardRef } from 'react';
import type { TheadProps } from "./TheadProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTheadTheme } from "./defaultTheadTheme";

export const Thead = forwardRef<HTMLTableSectionElement, TheadProps>(
  function Thead(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.thead ?? defaultTheadTheme, props, ref);
  }
);

Thead.displayName = 'Thead';
