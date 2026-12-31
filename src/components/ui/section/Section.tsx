import { forwardRef } from 'react';
import type { SectionProps } from "./SectionProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultSectionTheme } from "./defaultSectionTheme";

export const Section = forwardRef<HTMLDivElement, SectionProps>(
  function Section(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.section ?? defaultSectionTheme, props, ref);
  }
);

Section.displayName = 'Section';
