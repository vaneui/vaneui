import { useContext, useRef } from 'react';
import type { ThemeProps, ThemeProviderProps } from './themeTypes';
import { ThemeContext } from './themeContext';
import { defaultTheme } from './defaultTheme';
import { deepClone, deepMerge, resolveOverriddenDefaults, snapshotDefaults } from "./utils/deepMerge";
import { hasSameContent, snapshotContent } from './utils/contentSnapshot';
import { withCustomization } from './utils/customizeTheme';
import { useIsomorphicLayoutEffect } from './utils/isomorphicLayoutEffect';

type Options = Omit<ThemeProviderProps, 'children'>;

function makeTheme(
  parentTheme: ThemeProps | null,
  { theme: themeObject, themeDefaults, extraClasses, themeOverride, mergeStrategy }: Options
): ThemeProps {
  const baseTheme = mergeStrategy === 'replace'
    ? defaultTheme
    : parentTheme ?? defaultTheme;

  // keeps the context's identity across renders
  if (themeObject === undefined &&
      themeDefaults === undefined &&
      extraClasses === undefined &&
      typeof themeOverride !== 'function') {
    return baseTheme;
  }

  // No step writes to baseTheme: each copies what it changes and shares the rest.
  let finalTheme = themeObject
    ? deepMerge(baseTheme, themeObject)
    : baseTheme;

  // themeOverride may change anything it is given, so it gets a copy of the whole tree
  if (typeof themeOverride === 'function') {
    const clone = deepClone(finalTheme);
    const before = snapshotDefaults(clone);
    finalTheme = resolveOverriddenDefaults(themeOverride(clone), before);
  }

  if (themeDefaults !== undefined) {
    finalTheme = withCustomization(finalTheme, themeDefaults, 'defaults');
  }

  if (extraClasses !== undefined) {
    finalTheme = withCustomization(finalTheme, extraClasses, 'extraClasses');
  }

  return finalTheme;
}

/** A theme, the options last given for it, and what two of them held when it was made. */
interface MadeTheme {
  theme: ThemeProps;
  parentTheme: ThemeProps | null;
  options: Options;
  themeDefaults: unknown;
  extraClasses: unknown;
}

/* Written inline, `themeDefaults` and `extraClasses` are new objects on every render, so their content counts. */
function isMadeFrom(made: MadeTheme, parentTheme: ThemeProps | null, options: Options): boolean {
  const last = made.options;
  return parentTheme === made.parentTheme
    && options.mergeStrategy === last.mergeStrategy
    && options.theme === last.theme
    && options.themeOverride === last.themeOverride
    && (options.themeDefaults === last.themeDefaults || hasSameContent(options.themeDefaults, made.themeDefaults))
    && (options.extraClasses === last.extraClasses || hasSameContent(options.extraClasses, made.extraClasses));
}

export function ThemeProvider({ children, mergeStrategy = 'merge', ...given }: ThemeProviderProps) {
  const options: Options = { ...given, mergeStrategy };
  // null when this is the root provider (context default is null — P2-3)
  const parentTheme = useContext(ThemeContext);
  const lastRef = useRef<MadeTheme | null>(null);

  const last = lastRef.current;
  const made: MadeTheme = last && isMadeFrom(last, parentTheme, options)
    ? { ...last, options }
    : {
        theme: makeTheme(parentTheme, options),
        parentTheme,
        options,
        themeDefaults: snapshotContent(options.themeDefaults),
        extraClasses: snapshotContent(options.extraClasses),
      };
  // on commit, so that a render React throws away leaves nothing behind
  useIsomorphicLayoutEffect(() => {
    lastRef.current = made;
  });

  return (
    <ThemeContext.Provider value={made.theme}>
      {children}
    </ThemeContext.Provider>
  );
}
