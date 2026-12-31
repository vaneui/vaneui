import { forwardRef } from 'react';
import type { ContainerProps } from "./ContainerProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultContainerTheme } from "./defaultContainerTheme";

export const Container = forwardRef<HTMLDivElement, ContainerProps>(
  function Container(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.container ?? defaultContainerTheme, props, ref);
  }
);

Container.displayName = 'Container';
