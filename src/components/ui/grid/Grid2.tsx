import { forwardRef } from 'react';
import type { GridProps } from './GridProps';
import { themedElement } from '../../themedComponent';
import { useTheme } from "../../themeContext";
import { defaultGrid2Theme } from "./defaultGrid2Theme";

export const Grid2 = forwardRef<HTMLDivElement, GridProps>(
  function Grid2(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.grid2 ?? defaultGrid2Theme, props, ref);
  }
);

Grid2.displayName = 'Grid2';
