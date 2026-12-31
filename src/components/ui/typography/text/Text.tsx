import { forwardRef } from 'react';
import type { TextProps } from "../common";
import { useTheme } from "../../../themeContext";
import { themedElement } from "../../../themedComponent";
import { defaultTextTheme } from "./defaultTextTheme";

export const Text = forwardRef<HTMLParagraphElement, TextProps>(
  function Text(props, ref) {
    const theme = useTheme();
    return themedElement(theme?.text ?? defaultTextTheme, props, ref);
  }
);

Text.displayName = 'Text';
