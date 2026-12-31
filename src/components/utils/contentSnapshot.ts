/* In a snapshot, a value that is never the same: an app may edit it in place, and it is not read further. */
const NEVER_SAME = Symbol('never same');

// deeper than any theme goes, and an end for an object that holds itself
const MAX_DEPTH = 8;

const isPlainObject = (value: object): value is Record<PropertyKey, unknown> => {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/** What `value` holds now, for `hasSameContent`: plain objects are copied, all the way down. */
export function snapshotContent(value: unknown, depth = 0): unknown {
  if (typeof value !== 'object' || value === null) return value;
  if (!isPlainObject(value) || depth > MAX_DEPTH) return NEVER_SAME;
  const copy = Object.create(null) as Record<PropertyKey, unknown>;
  for (const key of Reflect.ownKeys(value)) copy[key] = snapshotContent(value[key], depth + 1);
  return copy;
}

/** Whether `value` holds what it held at the snapshot, in the same order: of two sizes the last one wins. */
export function hasSameContent(value: unknown, snapshot: unknown): boolean {
  if (typeof value !== 'object' || value === null) return Object.is(value, snapshot);
  if (typeof snapshot !== 'object' || snapshot === null || !isPlainObject(value)) return false;
  const held = snapshot as Record<PropertyKey, unknown>;
  const keys = Reflect.ownKeys(value);
  const heldKeys = Reflect.ownKeys(held);
  return keys.length === heldKeys.length
    && keys.every((key, index) => key === heldKeys[index] && hasSameContent(value[key], held[key]));
}
