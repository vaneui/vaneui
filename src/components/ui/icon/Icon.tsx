import { forwardRef } from 'react';
import type { IconProps } from "./IconProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { defaultIconTheme } from "./defaultIconTheme";

export const Icon = forwardRef<HTMLSpanElement, IconProps>(
  function Icon(props, ref) {
    const theme = useTheme();
    // A named icon is an image; any other is hidden as decoration. The app's own role or aria-hidden wins.
    const hasAccessibleName = Boolean(
      props['aria-label'] || props['aria-labelledby'] || props.title
    );
    const a11yProps =
      props.role === undefined && props['aria-hidden'] === undefined
        ? hasAccessibleName
          ? { role: 'img' as const }
          : { 'aria-hidden': true as const }
        : {};
    return <ThemedComponent theme={theme?.icon ?? defaultIconTheme} ref={ref} {...props} {...a11yProps} />;
  }
);

Icon.displayName = 'Icon';
