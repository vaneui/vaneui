import { ComponentKeys, type ComponentCategoryKey } from './keys';

/**
 * On/off props that were renamed, old name to new. Both names are in ComponentKeys and do the same:
 * the theme engine resolves, and a ThemeProvider stores, every one of them under the new name.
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

const OLD_NAMES = Object.keys(DeprecatedKeys) as DeprecatedKey[];
const newNames = new Map<string, string>(Object.entries(DeprecatedKeys));
const oldNames = new Map<string, string>(OLD_NAMES.map(name => [DeprecatedKeys[name], name]));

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

/** The same values under the new names, in the same order; the object itself when it holds no old one. */
export function withCanonicalKeys<T extends object>(values: T): T {
  // an app may pass null for a part of its theme or its defaults
  if (!values || !OLD_NAMES.some(name => name in values)) return values;
  const given = values as Record<string, unknown>;
  const renamed: Record<string, unknown> = {};
  for (const name of Object.keys(given)) {
    const key = canonicalKey(name);
    renamed[key] = readKey(given, key);
  }
  return renamed as T;
}
