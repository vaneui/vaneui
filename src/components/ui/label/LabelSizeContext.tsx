import { createContext, useContext } from 'react';
import type React from 'react';
import type { SizeKey } from '../props';
import type { ComponentTheme } from '../theme/common';
import { mergeDefaults } from '../../utils/deepMerge';
import { pickFirstTruthyKeyByCategory } from '../../utils/componentUtils';

/**
 * Resolved size of the nearest Label ancestor, consumed by its form children
 * (Input, Checkbox). A scalar context instead of a nested ThemeProvider, so
 * mounting a Label never forks the theme graph — useTheme() inside a Label
 * subtree returns the same object as outside.
 */
export const LabelSizeContext = createContext<SizeKey | null>(null);

export function useLabelSizeContext(): SizeKey | null {
  return useContext(LabelSizeContext);
}

/**
 * Whether the size in LabelSizeContext was chosen (a size prop on the Label or Field, or a
 * ThemeProvider default for it) rather than the Label's or Field's own built-in size. A built-in
 * size gives way to a ThemeProvider default set for the control itself; a chosen one does not.
 */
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
type ThemeableProps = { className?: string; children?: React.ReactNode; tag?: React.ElementType };

/* Derives a theme whose size default is the size a parent hands down (merged at defaults level, so
   an explicit child size still wins); withDefaults shares themes/base by reference, so it's cheap.
   The order, strongest first: the component's size prop, a size chosen on the parent, a
   ThemeProvider default for the component, the parent's built-in size, the component's own. So a
   parent's built-in size (`chosen` false) leaves a theme whose size a ThemeProvider set alone. */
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
  // withDefaults resets extraClasses; share the source theme's so extra
  // classes from an outer ThemeProvider still apply inside a Label
  derived.extraClasses = theme.extraClasses;
  return derived;
}

/**
 * The size a component that hands its size down resolves (its prop, else its theme after the
 * parent's size), and whether that size was chosen: by its own prop, by a chosen parent size, or by
 * a ThemeProvider default for the component.
 */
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
