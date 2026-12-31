import { forwardRef } from 'react';
import type { GridProps } from './GridProps';
import { themedElement } from '../../themedComponent';
import { useTheme } from "../../themeContext";
import { defaultGrid4Theme } from "./defaultGrid4Theme";

export const Grid4 = forwardRef<HTMLDivElement, GridProps>(
  function Grid4(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.grid4 ?? defaultGrid4Theme, props, ref);
  }
);

Grid4.displayName = 'Grid4';
