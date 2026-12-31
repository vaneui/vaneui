import { DeepPartial } from "./deepPartial";
import { ComponentKeys, canonicalKey, withBothNames } from "../ui/props";
import { MULTI_VALUE_CATEGORIES } from "./componentUtils";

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

// No map of visited nodes, on purpose: overrides edit clones in place, so a shared node needs a copy per use.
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

// reverse-lookups built once at module load (key → its exclusive group, and the sides that add up)
const keyToGroup = new Map<string, readonly string[]>();
const sideKeys = new Set<string>();
for (const [category, group] of Object.entries<readonly string[]>(ComponentKeys)) {
  for (const key of group) {
    keyToGroup.set(key, group);
    // `border` and `noBorder` stand for the whole box, so they replace the sides
    if (MULTI_VALUE_CATEGORIES.has(category) && key !== category && !key.startsWith('no')) sideKeys.add(key);
  }
}

const findGroup = (key: string) => keyToGroup.get(key);

export const mergeDefaults = (
  baseDefaults: Record<string, boolean>,
  overrides: Record<string, boolean>
): Record<string, boolean> => {
  const finalDefaults = {...baseDefaults};
  const overrideDefaults = withBothNames(overrides);
  const sidesTurnedOn = new Set<string>();

  for (const key in overrideDefaults) {
    if (Object.prototype.hasOwnProperty.call(overrideDefaults, key)) {
      const overrideValue = overrideDefaults[key];

      // setting one exclusive-group key to true resets the others to false, but the sides set with it
      if (overrideValue) {
        const isSide = sideKeys.has(key);
        const group = findGroup(key);
        if (group) {
          group.forEach(groupKey => {
            if (canonicalKey(groupKey) !== canonicalKey(key) && !(isSide && sidesTurnedOn.has(groupKey))) {
              finalDefaults[groupKey] = false;
            }
          });
        }
        if (isSide) sidesTurnedOn.add(key);
      }

      finalDefaults[key] = overrideValue;
    }
  }

  return withBothNames(finalDefaults);
};

type ComponentThemeNode = { defaults: Record<string, boolean>; extraClasses: Record<string, string> };

/* The tree with each component theme replaced by what `change` returns. Parents are copied, never written to. */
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

/** A key a `themeOverride` turns on wins over its group's earlier keys. Changed nodes are copied, never edited. */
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
    return Object.assign(copyNode(node), { defaults, extraClasses });
  });
