import { useContext, useMemo } from 'react';
import type { ThemeProviderProps } from './themeTypes';
import { ThemeContext } from './themeContext';
import { defaultTheme } from './defaultTheme';
import { copyNode, deepClone, deepMerge, mergeDefaults, resolveOverriddenDefaults, snapshotDefaults } from "./utils/deepMerge";
import { withBothNames } from "./ui/props";

// the usual mistake is `{ button: { filled: true } }`, which has to name the part: `button.main`
const warnDeadCustomization = (option: string, path: string, hint: string): void => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `VaneUI ThemeProvider: ${option} path "${path}" does not match any theme node and will have no effect. ${hint}`
    );
  }
};

const SUB_THEME_HINT = 'Components with sub-themes need the nested form, e.g. { button: { main: { filled: true } } }.';

type ThemeNode = Record<string, unknown>;

const isObjectLike = (value: unknown): value is ThemeNode =>
  typeof value === 'object' && value !== null;

// the two per-node slots a provider customizes, and how an incoming value combines with the node's own
const CUSTOMIZATION_SLOTS = {
  defaults: {
    option: 'themeDefaults',
    merge: (current: ThemeNode, incoming: ThemeNode): ThemeNode =>
      mergeDefaults(current as Record<string, boolean>, incoming as Record<string, boolean>),
  },
  extraClasses: {
    option: 'extraClasses',
    merge: (current: ThemeNode, incoming: ThemeNode): ThemeNode =>
      withBothNames({ ...current, ...withBothNames(incoming) }),
  },
} as const;

type CustomizationSlot = keyof typeof CUSTOMIZATION_SLOTS;

/* Copies only the changed nodes and their ancestors, so the base theme and its class caches stay as they are. */
function withCustomization<T>(
  themeNode: T,
  customization: unknown,
  slot: CustomizationSlot,
  path: string = ''
): T {
  if (!isObjectLike(themeNode) || !isObjectLike(customization)) {
    return themeNode;
  }

  // a node that owns the slot takes the customization, unless the customization nests the slot name itself
  const current = slot in themeNode ? themeNode[slot] : undefined;
  if (isObjectLike(current) && !(slot in customization)) {
    const copy: ThemeNode = copyNode(themeNode);
    copy[slot] = CUSTOMIZATION_SLOTS[slot].merge(current, customization);
    return copy as T;
  }

  let copy: ThemeNode | undefined;
  for (const key in customization) {
    const keyPath = path ? `${path}.${key}` : key;
    const child = key in themeNode ? themeNode[key] : undefined;
    const childCustomization = customization[key];
    // an absent branch (`button: compact ? { ... } : undefined`) customizes nothing, as in deepMerge
    if (childCustomization === undefined || childCustomization === null) {
      continue;
    }
    if (isObjectLike(child) && isObjectLike(childCustomization)) {
      const nextChild = withCustomization(child, childCustomization, slot, keyPath);
      if (nextChild !== child) {
        copy ??= copyNode(themeNode);
        copy[key] = nextChild;
      }
    } else {
      warnDeadCustomization(CUSTOMIZATION_SLOTS[slot].option, keyPath, SUB_THEME_HINT);
    }
  }

  return (copy ?? themeNode) as T;
}

export function ThemeProvider(
  {
    children,
    theme: themeObject,
    themeDefaults,
    extraClasses,
    themeOverride,
    mergeStrategy = 'merge'
  }: ThemeProviderProps) {
  // null when this is the root provider (context default is null — P2-3)
  const parentTheme = useContext(ThemeContext);

  const mergedTheme = useMemo(() => {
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
    },
    [themeObject, themeDefaults, extraClasses, themeOverride, mergeStrategy, parentTheme]
  );

  return (
    <ThemeContext.Provider value={mergedTheme}>
      {children}
    </ThemeContext.Provider>
  );
}
