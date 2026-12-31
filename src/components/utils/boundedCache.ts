export interface BoundedCache<V> {
  get(key: string): V | undefined;
  set(key: string, value: V): void;
}

/** A map that keeps the last `limit` entries read or written, and never holds more than twice as many. */
export function createBoundedCache<V>(limit: number): BoundedCache<V> {
  // two generations: a full `recent` becomes `older`, and what was in `older` and not used since is dropped
  let recent = new Map<string, V>();
  let older = new Map<string, V>();

  const set = (key: string, value: V): void => {
    if (recent.size >= limit && !recent.has(key)) {
      older = recent;
      recent = new Map();
    }
    recent.set(key, value);
  };

  return {
    get(key) {
      const value = recent.get(key);
      if (value !== undefined) return value;
      const olderValue = older.get(key);
      if (olderValue !== undefined) set(key, olderValue);
      return olderValue;
    },
    set,
  };
}
