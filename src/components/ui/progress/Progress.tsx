import { forwardRef, type CSSProperties } from 'react';
import type { ProgressProps } from "./ProgressProps";
import { ThemedComponent } from "../../themedComponent";
import { useTheme } from "../../themeContext";
import { pickFirstTruthyKeyByCategory } from "../../utils/componentUtils";
import { defaultProgressTheme } from "./defaultProgressTheme";
import { defaultProgressFillTheme } from "./defaultProgressFillTheme";
import { progressDefaults } from "./progressDefaults";

// only what differs from the default goes to the fill, so a progress.fill provider default still applies
const FILL_CATEGORIES = ['appearance', 'shape', 'transition'] as const;

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  function Progress({ value, max = 100, indeterminate, style, ...props }, ref) {
    const theme = useTheme();
    const trackTheme = theme?.progress.main ?? defaultProgressTheme;
    const fillTheme = theme?.progress.fill ?? defaultProgressFillTheme;

    const range = Number.isFinite(max) && max > 0 ? max : 0;
    const current = Math.min(Math.max(typeof value === 'number' && Number.isFinite(value) ? value : 0, 0), range);
    const ratio = range > 0 ? current / range : 0;

    const raw = props as unknown as Record<string, unknown>;
    // scrollProgress stays in the props for the theme (its class); a theme default turns it on too
    const scroll = pickFirstTruthyKeyByCategory(raw, trackTheme.defaults as unknown as Record<string, unknown>, 'scrollProgress') === 'scrollProgress';
    const fillProps: Record<string, boolean> = {};
    for (const category of FILL_CATEGORIES) {
      const key = pickFirstTruthyKeyByCategory(raw, trackTheme.defaults as unknown as Record<string, unknown>, category);
      const explicit = pickFirstTruthyKeyByCategory(raw, {}, category);
      const libraryKey = pickFirstTruthyKeyByCategory({}, progressDefaults as unknown as Record<string, unknown>, category);
      if (key && (explicit || key !== libraryKey)) fillProps[key] = true;
    }

    if (scroll) {
      // the scrollbar tells the position already, so this one is hidden from assistive technology
      return (
        <ThemedComponent ref={ref} theme={trackTheme} aria-hidden="true" {...{ ...props, style }}>
          <ThemedComponent theme={fillTheme} {...fillProps} />
        </ThemedComponent>
      );
    }

    return (
      <ThemedComponent
        ref={ref}
        theme={trackTheme}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={range}
        // indeterminate: no aria-valuenow, which is how assistive tech tells "busy" from a value
        aria-valuenow={indeterminate ? undefined : current}
        data-indeterminate={indeterminate ? 'true' : undefined}
        {...{ ...props, style: indeterminate ? style : { ...style, '--progress': ratio } as CSSProperties }}
      >
        <ThemedComponent theme={fillTheme} aria-hidden="true" {...fillProps} />
      </ThemedComponent>
    );
  }
);

Progress.displayName = 'Progress';
