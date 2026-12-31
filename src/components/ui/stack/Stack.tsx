import { forwardRef } from 'react';
import type { StackProps } from "./StackProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { focusRingProps } from "../../utils/focusRing";
import { defaultStackTheme } from "./defaultStackTheme";

export const Stack = forwardRef<HTMLDivElement, StackProps>(
  function Stack(props, ref) {
    const stackTheme = useTheme()?.stack ?? defaultStackTheme;
    // A focus ring only with an href, which renders an <a>.
    const focusInjection = focusRingProps(stackTheme, props, !!props.href);
    return <ThemedComponent ref={ref} theme={stackTheme} {...focusInjection} {...props} />
  }
);

Stack.displayName = 'Stack';
