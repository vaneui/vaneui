// Only the context, the hook and types: a theme import here would pull every theme into each component.

import { createContext, useContext } from 'react';
import type { ThemeProps } from './themeTypes';

/** @internal For ThemeProvider, Tooltip and Menu, which give it a value; an app uses `useTheme()`. */
export const ThemeContext = createContext<ThemeProps | null>(null);

/** The active theme, or `null` without a `ThemeProvider`, where each component uses its own default theme. */
export function useTheme(): ThemeProps | null {
  return useContext(ThemeContext);
}

export type {
  ThemeProps,
  PartialTheme,
  ThemeDefaults,
  ThemeExtraClasses,
  ThemeProviderProps,
  MergeStrategy,
} from './themeTypes';
