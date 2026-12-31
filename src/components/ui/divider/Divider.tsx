import { forwardRef } from 'react';
import type { DividerProps } from "./DividerProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { defaultDividerTheme } from "./defaultDividerTheme";

export const Divider = forwardRef<HTMLDivElement, DividerProps>(
  function Divider(props, ref) {
    const dividerTheme = useTheme()?.divider ?? defaultDividerTheme;
    // the line that is drawn, also when a provider default sets it
    const orientation = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>, dividerTheme.defaults as Record<string, unknown>, 'orientation');
    return (
      <ThemedComponent
        theme={dividerTheme}
        ref={ref}
        role="separator"
        aria-orientation={orientation ?? 'horizontal'}
        {...props}
      />
    );
  }
);

Divider.displayName = 'Divider';
