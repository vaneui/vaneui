import { forwardRef } from 'react';
import type { TypographyProps } from "../common";
import { useTheme } from "../../../themeContext";
import { themedElement } from "../../../themedComponent";
import { defaultTitleTheme } from "./defaultTitleTheme";

export const Title = forwardRef<HTMLHeadingElement, TypographyProps>(
  function Title(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.title ?? defaultTitleTheme, props, ref);
  }
);

Title.displayName = 'Title';
