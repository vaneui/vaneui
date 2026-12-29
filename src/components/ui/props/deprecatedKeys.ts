import { ComponentKeys, type ComponentCategoryKey } from './keys';

/** Renamed on/off props, old name to new. Both are in ComponentKeys and do the same. */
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

/** The value under either name; the new one wins unless it is undefined. */
export function readKey<V>(values: Record<string, V>, key: string): V {
  const value = values[key];
  if (value !== undefined) return value;
  const oldName = oldNames.get(key);
  return oldName === undefined ? value : values[oldName];
}

/* What a theme stored for each renamed prop. A symbol stays out of key lists, and a spread copies it. */
const STORED = Symbol('stored');
type Values = Record<string, unknown> & { [STORED]?: Record<string, unknown> };

/** Holds each renamed prop under both names. The one an app changed or removed decides, the new one if both. */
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
