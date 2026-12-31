import { forwardRef } from 'react';
import type { GridProps } from './GridProps';
import { themedElement } from '../../themedComponent';
import { useTheme } from "../../themeContext";
import { defaultGrid5Theme } from "./defaultGrid5Theme";

export const Grid5 = forwardRef<HTMLDivElement, GridProps>(
  function Grid5(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.grid5 ?? defaultGrid5Theme, props, ref);
  }
);

Grid5.displayName = 'Grid5';
