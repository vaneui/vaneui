import { ComponentKeys, type ComponentCategoryKey } from '../ui/props';

/** The names of every on/off prop in these categories. */
export const keysOfCategories = (...categories: ComponentCategoryKey[]): ReadonlySet<string> =>
  new Set(categories.flatMap(category => ComponentKeys[category] as readonly string[]));

/** The props without these keys, for a component that would write them as attributes. The same object if it has none. */
export function withoutKeys<P extends object>(props: P, keys: ReadonlySet<string>): P {
  if (!Object.keys(props).some(key => keys.has(key))) return props;
  return Object.fromEntries(Object.entries(props).filter(([key]) => !keys.has(key))) as P;
}

const WORD_BREAK_KEYS = keysOfCategories('wordBreak');

/** The props of a text field, whose text a word break prop does not reach. */
export const withoutWordBreak = <P extends object>(props: P): P => withoutKeys(props, WORD_BREAK_KEYS);
