import { forwardRef } from 'react';
import type { TypographyProps } from "../common";
import { useTheme } from "../../../themeContext";
import { themedElement } from "../../../themedComponent";
import { defaultPageTitleTheme } from "./defaultPageTitleTheme";

export const PageTitle = forwardRef<HTMLHeadingElement, TypographyProps>(
  function PageTitle(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.pageTitle ?? defaultPageTitleTheme, props, ref);
  }
);

PageTitle.displayName = 'PageTitle';
