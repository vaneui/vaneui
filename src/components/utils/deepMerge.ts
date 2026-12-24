import { DeepPartial } from "./deepPartial";
import { ComponentKeys, canonicalKey, withBothNames } from "../ui/props";

const isObject = (item: unknown): item is Record<string, unknown> => {
  return item !== null && typeof item === 'object' && !Array.isArray(item);
};

/** Shallow copy that keeps the prototype, so a ComponentTheme or mapper instance stays one. */
export const copyNode = <T extends object>(node: T): T =>
  Array.isArray(node)
    ? ([...node] as unknown as T)
    : Object.assign(Object.create(Object.getPrototypeOf(node)), node);

export const deepMerge = <T extends object>(
  target: T,
  source: DeepPartial<T>
): T => {
  const output = Object.assign(Object.create(Object.getPrototypeOf(target)), target);

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key as keyof typeof source];
      const targetValue = output[key];

      if (sourceValue === undefined) {
        continue;
      }

      // 'defaults' uses mergeDefaults so exclusive groups (size, appearance, ...) are reset correctly
      if (
        key === 'defaults' &&
        isObject(targetValue) &&
        isObject(sourceValue)
      ) {
        output[key] = mergeDefaults(
          targetValue as Record<string, boolean>,
          sourceValue as Record<string, boolean>
        );
      }
      else if (isObject(targetValue) && isObject(sourceValue)) {
        // extra classes, or the fields of a class mapper: both take a renamed prop under either name
        const merged = deepMerge(
          targetValue,
          withBothNames(sourceValue) as DeepPartial<typeof targetValue>
        );
        output[key] = key === 'extraClasses' ? withBothNames(merged) : merged;
      }
      else {
        output[key] = sourceValue;
      }
    }
  }

  return output;
};

// NOTE: deliberately NO visited/identity map — theme nodes shared between
// components (e.g. a mapper tree used by several ComponentThemes) MUST be
// forked per occurrence, because themeOverride callbacks mutate cloned nodes
// in place and rely on per-component isolation.
export const deepClone = <T extends object>(source: T): T => {
  if (Array.isArray(source)) {
    return source.map(item => (isObject(item) ? deepClone(item) : item)) as unknown as T;
  }

  if (!isObject(source)) {
    return source;
  }

  const output = Object.assign(Object.create(Object.getPrototypeOf(source)), source);

  for (const key in output) {
    if (Object.prototype.hasOwnProperty.call(output, key)) {
      output[key] = deepClone(output[key]);
    }
  }

  return output;
}

// reverse-lookup built once at module load (key → its exclusive group)
const keyToGroup = new Map<string, readonly string[]>();
for (const group of Object.values(ComponentKeys)) {
  for (const key of group as readonly string[]) {
    keyToGroup.set(key, group as readonly string[]);
  }
}

const findGroup = (key: string) => keyToGroup.get(key);

export const mergeDefaults = (
  baseDefaults: Record<string, boolean>,
  overrides: Record<string, boolean>
): Record<string, boolean> => {
  const finalDefaults = {...baseDefaults};
  const overrideDefaults = withBothNames(overrides);

  for (const key in overrideDefaults) {
    if (Object.prototype.hasOwnProperty.call(overrideDefaults, key)) {
      const overrideValue = overrideDefaults[key];

      // setting one exclusive-group key to true resets the others to false
      if (overrideValue) {
        const group = findGroup(key);
        if (group) {
          group.forEach(groupKey => {
            if (canonicalKey(groupKey) !== canonicalKey(key)) {
              finalDefaults[groupKey] = false;
            }
          });
        }
      }

      finalDefaults[key] = overrideValue;
    }
  }

  return withBothNames(finalDefaults);
};

type ComponentThemeNode = { defaults: Record<string, boolean>; extraClasses: Record<string, string> };

/* The tree with every component theme in it (a node with `defaults`, `base` and `themes`) replaced by
   what `change` returns for it. The parents of a replaced one are copied, never written to. A
   component theme holds no other one, so the walk stops there. */
const mapComponentThemes = <T>(tree: T, change: (node: ComponentThemeNode) => ComponentThemeNode): T => {
  if (!isObject(tree)) return tree;
  if (isObject(tree.defaults) && 'base' in tree && 'themes' in tree) {
    return change(tree as unknown as ComponentThemeNode) as T;
  }
  let copy: Record<string, unknown> | undefined;
  for (const key in tree) {
    const child = tree[key];
    const changed = mapComponentThemes(child, change);
    if (changed !== child) (copy ??= copyNode(tree))[key] = changed;
  }
  return (copy ?? tree) as T;
};

/** Copies of every component theme's defaults, taken before a `themeOverride` callback runs. */
export const snapshotDefaults = (tree: object): Map<object, Record<string, boolean>> => {
  const before = new Map<object, Record<string, boolean>>();
  mapComponentThemes(tree, node => {
    before.set(node, { ...node.defaults });
    return node;
  });
  return before;
};

/**
 * A `themeOverride` may replace a node's defaults with a spread (`{ ...defaults, lg: true }`) or edit
 * them in place. The old key of the group (`sm`) stays true next to the new one, and the canonical
 * key order then picked the old one, so `lg`, `ghost` or `danger` did nothing. A key the override
 * turned on wins over the keys of its group that were on before, as in `themeDefaults`.
 * A renamed key it changed under one name, in the defaults or the extra classes, changes under both.
 *
 * Returns the theme. The nodes the override was given are changed in place; one the app built itself
 * is copied, because it may be frozen or in use elsewhere.
 */
export const resolveOverriddenDefaults = <T extends object>(theme: T, before: Map<object, Record<string, boolean>>): T =>
  mapComponentThemes(theme, node => {
    let defaults = withBothNames(node.defaults);
    const extraClasses = withBothNames(node.extraClasses);
    const old = before.get(node);
    const turnedOn = old ? Object.keys(defaults).filter(key => defaults[key] === true && old[key] !== true) : [];
    if (turnedOn.length > 0) {
      defaults = mergeDefaults(defaults, Object.fromEntries(turnedOn.map(key => [key, true])));
    }
    if (defaults === node.defaults && extraClasses === node.extraClasses) return node;
    return Object.assign(old ? node : copyNode(node), { defaults, extraClasses });
  });
