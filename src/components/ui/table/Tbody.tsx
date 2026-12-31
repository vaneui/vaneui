import { forwardRef } from 'react';
import type { TbodyProps } from "./TbodyProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultTbodyTheme } from "./defaultTbodyTheme";

export const Tbody = forwardRef<HTMLTableSectionElement, TbodyProps>(
  function Tbody(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.tbody ?? defaultTbodyTheme, props, ref);
  }
);

Tbody.displayName = 'Tbody';
