import { forwardRef } from 'react';
import type { TypographyProps } from "../common";
import { useTheme } from "../../../themeContext";
import { themedElement } from "../../../themedComponent";
import { defaultSectionTitleTheme } from "./defaultSectionTitleTheme";

export const SectionTitle = forwardRef<HTMLHeadingElement, TypographyProps>(
  function SectionTitle(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.sectionTitle ?? defaultSectionTitleTheme, props, ref);
  }
);

SectionTitle.displayName = 'SectionTitle';
