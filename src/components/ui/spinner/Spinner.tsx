import { forwardRef } from 'react';
import type { SpinnerProps } from "./SpinnerProps";
import { themedElement } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultSpinnerTheme } from "./defaultSpinnerTheme";

export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(
  function Spinner(props, ref) {
    const theme = useTheme();
    // role=status makes the busy state perceivable; consumers name it with aria-label
    return themedElement(theme?.spinner ?? defaultSpinnerTheme, { role: 'status', ...props }, ref);
  }
);

Spinner.displayName = 'Spinner';
