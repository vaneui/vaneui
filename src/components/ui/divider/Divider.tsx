import { forwardRef } from 'react';
import type { DividerProps } from "./DividerProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { defaultDividerTheme } from "./defaultDividerTheme";

/** What in `style` sets the height of a vertical line, or its place. */
const PLACING_STYLES = ['height', 'blockSize', 'maxHeight', 'maxBlockSize', 'alignSelf', 'position'] as const;

export const Divider = forwardRef<HTMLDivElement, DividerProps>(
  function Divider(props, ref) {
    const dividerTheme = useTheme()?.divider ?? defaultDividerTheme;
    // the line that is drawn, also when a provider default sets it
    const orientation = pickFirstTruthyKeyByCategory(
      props as Record<string, unknown>, dividerTheme.defaults as Record<string, unknown>, 'orientation');
    // CSS cannot tell whether a class of the app sets a height, so a line with one is placed by the Row, not stretched
    const takesRowHeight = orientation === 'vertical'
      && !props.className
      && PLACING_STYLES.every(name => props.style?.[name] == null)
      && !dividerTheme.hasExtraClasses(props);
    return (
      <ThemedComponent
        theme={dividerTheme}
        ref={ref}
        role="separator"
        aria-orientation={orientation ?? 'horizontal'}
        data-row-height={takesRowHeight ? '' : undefined}
        {...props}
      />
    );
  }
);

Divider.displayName = 'Divider';
