import { forwardRef } from 'react';
import type { StackProps } from "./StackProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultStackTheme } from "./defaultStackTheme";

export const Stack = forwardRef<HTMLDivElement, StackProps>(
  function Stack(props, ref) {
    const theme = useTheme();
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = props.href && !props.noFocusVisible ? { focusVisible: true as const } : undefined;
    return <ThemedComponent ref={ref} theme={theme?.stack ?? defaultStackTheme} {...focusInjection} {...props} />
  }
);

Stack.displayName = 'Stack';
