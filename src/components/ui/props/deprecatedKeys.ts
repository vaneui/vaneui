import { ComponentKeys, type ComponentCategoryKey } from './keys';

/**
 * On/off props that were renamed, old name to new. Both names are in ComponentKeys and do the same:
 * the theme engine resolves every one of them to its new name, and a ThemeProvider stores it under
 * both (`withBothNames`).
 */
export const DeprecatedKeys = {
  desktopHide: 'laptopHide',
  desktopShow: 'laptopShow',
  desktopStack: 'laptopStack',
  desktopWFull: 'laptopWFull',
  flexNoWrap: 'flexNowrap',
  radiogroup: 'radioGroup',
} as const;

/** The old name of a renamed on/off prop */
export type DeprecatedKey = keyof typeof DeprecatedKeys;

const newNames = new Map<string, string>(Object.entries(DeprecatedKeys));
const oldNames = new Map<string, string>(Object.entries(DeprecatedKeys).map(([oldName, newName]) => [newName, oldName]));
const BOTH_NAMES = Object.entries(DeprecatedKeys).flat();

/** The keys of each category as the theme engine resolves them: ComponentKeys without the old names. */
export const CanonicalKeys = Object.fromEntries<readonly string[]>(
  Object.entries<readonly string[]>(ComponentKeys).map(([category, keys]) => [category, keys.filter(key => !newNames.has(key))])
) as Record<ComponentCategoryKey, readonly string[]>;

/** The new name of a key (the key itself when it was not renamed). */
export const canonicalKey = (key: string): string => newNames.get(key) ?? key;

/** What a set of props, defaults or extra classes holds for a canonical key, under either name: the
 *  new name wins unless it is undefined. */
export function readKey<V>(values: Record<string, V>, key: string): V {
  const value = values[key];
  if (value !== undefined) return value;
  const oldName = oldNames.get(key);
  return oldName === undefined ? value : values[oldName];
}

/* On the values a theme holds: what it stored for each renamed prop, by the new name. A symbol, so no
   list of the keys shows it; enumerable, so a spread copy brings it along. */
const STORED = Symbol('stored');
type Values = Record<string, unknown> & { [STORED]?: Record<string, unknown> };

/**
 * The `defaults` or `extraClasses` of a component theme with every renamed prop under both names, so
 * an app's `themeOverride` or `useTheme()` reads the same value from either. Values go through this
 * whenever they enter a theme. The object itself comes back when it holds no renamed prop.
 *
 * An app may have changed or removed only one of the two names, in place or in a copy. It is the one
 * that no longer holds the stored value, and it decides for both. With both changed the new name
 * wins, unless it is undefined. An object the app wrote out itself has no stored values, so a name
 * missing from it was never removed.
 */
export function withBothNames<T extends object>(values: T): T {
  // an app may pass null for a part of its theme or its defaults
  if (!values || !(STORED in values || BOTH_NAMES.some(name => name in values))) return values;
  const given = values as Values;
  const before = given[STORED] ?? {};
  const stored: Record<string, unknown> = {};
  const result: Values = { [STORED]: stored };
  // in the order of the given keys: in themeDefaults the last one of a group wins
  for (const name of Object.keys(given)) {
    const newName = canonicalKey(name);
    const oldName = oldNames.get(newName);
    if (oldName === undefined) {
      result[name] = given[name];
      continue;
    }
    const changed = [given[newName], given[oldName]].filter(value => value !== before[newName]);
    const value = changed.length > 0 ? changed.find(v => v !== undefined) : before[newName];
    result[newName] = result[oldName] = stored[newName] = value;
  }
  return result as T;
}
