import { forwardRef } from 'react';
import type { CaptionProps } from "./CaptionProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultCaptionTheme } from "./defaultCaptionTheme";

export const Caption = forwardRef<HTMLTableCaptionElement, CaptionProps>(
  function Caption(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.table.caption ?? defaultCaptionTheme, props, ref);
  }
);

Caption.displayName = 'Caption';
