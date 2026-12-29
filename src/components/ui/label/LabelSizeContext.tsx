import { createContext, useContext } from 'react';
import type React from 'react';
import type { AsProps, SizeKey } from '../props';
import type { ComponentTheme } from '../theme/common';
import { mergeDefaults } from '../../utils/deepMerge';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';

/** The size of the nearest Label or Field, for its controls. A string, so no theme is copied for it. */
export const LabelSizeContext = createContext<SizeKey | null>(null);

export function useLabelSizeContext(): SizeKey | null {
  return useContext(LabelSizeContext);
}

/** Whether that size was chosen; a built-in one gives way to a provider default for the control. */
export const LabelSizeChosenContext = createContext<boolean>(true);

/** The size a parent hands down, and whether it was chosen (see LabelSizeChosenContext). */
export interface PassedSize {
  size: SizeKey | null;
  chosen: boolean;
}

export function usePassedLabelSize(): PassedSize {
  return { size: useContext(LabelSizeContext), chosen: useContext(LabelSizeChosenContext) };
}

// mirrors ComponentTheme's own (unexported) props constraint
type ThemeableProps = AsProps & { className?: string; children?: React.ReactNode };

/* A theme with the parent's size as its default. A built-in one (`chosen` false) leaves a provider default alone. */
export function withLabelSizeDefault<P extends ThemeableProps, T extends object>(
  theme: ComponentTheme<P, T>,
  size: SizeKey | null,
  chosen: boolean = true
): ComponentTheme<P, T> {
  if (size === null) {
    return theme;
  }
  if (!chosen && theme.hasCustomDefault('size')) {
    return theme;
  }
  const derived = theme.withDefaults(
    mergeDefaults(theme.defaults as Record<string, boolean>, { [size]: true }) as Partial<P>
  );
  // withDefaults resets extraClasses, and those of an outer provider still apply inside a Label
  derived.extraClasses = theme.extraClasses;
  return derived;
}

/** The size a component hands down, and whether a prop, a chosen parent size or a provider default chose it. */
export function resolvePassedSize<P extends ThemeableProps, T extends object>(
  props: object,
  baseTheme: ComponentTheme<P, T>,
  derivedTheme: ComponentTheme<P, T>,
  passed: PassedSize
): PassedSize {
  const own = pickFirstTruthyKeyByCategory(props as Record<string, unknown>, {}, 'size') as SizeKey | undefined;
  const size = own
    ?? (pickFirstTruthyKeyByCategory({}, derivedTheme.defaults as Record<string, unknown>, 'size') as SizeKey | undefined)
    ?? null;
  const chosen = own !== undefined
    || (passed.size !== null && passed.chosen)
    || baseTheme.hasCustomDefault('size');
  return { size, chosen };
}
