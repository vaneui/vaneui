import { twMerge } from "tailwind-merge";

/** The colon after a class's variants, or -1. One inside `[...]` or `(...)` belongs to the value. */
export function variantEnd(cls: string): number {
  let depth = 0;
  let end = -1;
  for (let i = 0; i < cls.length; i++) {
    const char = cls[i];
    if (char === '[' || char === '(') {
      depth++;
    } else if (char === ']' || char === ')') {
      depth--;
    } else if (char === ':' && depth === 0) {
      end = i;
    }
  }
  return end;
}

const NONE: ReadonlySet<string> = new Set();

/* className → the responsive classes it overrides, per theme. Capped, so that new class names cannot fill it. */
const overriddenCache = new WeakMap<ReadonlySet<string>, Map<string, ReadonlySet<string>>>();
const MAX_CACHED_CLASS_NAMES = 200;

function findOverridden(responsive: ReadonlySet<string>, className: string): ReadonlySet<string> {
  // only a user class with no variant speaks for every width
  const plain = className.split(/\s+/).filter(cls => cls && variantEnd(cls) === -1).join(' ');
  if (!plain) {
    return NONE;
  }
  const plainMerged = twMerge(plain);
  const overridden = new Set<string>();
  for (const cls of responsive) {
    // overridden when the class, without its variant, adds nothing in front of the user's classes
    if (twMerge(`${cls.slice(variantEnd(cls) + 1)} ${plain}`) === plainMerged) {
      overridden.add(cls);
    }
  }
  return overridden.size > 0 ? overridden : NONE;
}

/** The theme's classes without the below-breakpoint ones that `className` overrides, which twMerge keeps. */
export function dropOverriddenResponsiveClasses(
  themeClasses: readonly string[],
  responsive: ReadonlySet<string>,
  className: string,
): readonly string[] {
  if (responsive.size === 0) {
    return themeClasses;
  }
  let byClassName = overriddenCache.get(responsive);
  if (byClassName === undefined) {
    byClassName = new Map();
    overriddenCache.set(responsive, byClassName);
  }
  let overridden = byClassName.get(className);
  if (overridden === undefined) {
    overridden = findOverridden(responsive, className);
    if (byClassName.size >= MAX_CACHED_CLASS_NAMES) {
      byClassName.clear();
    }
    byClassName.set(className, overridden);
  }
  if (overridden === NONE) {
    return themeClasses;
  }

  const kept: string[] = [];
  for (const entry of themeClasses) {
    if (!entry.includes(' ')) {
      if (!overridden.has(entry)) kept.push(entry);
      continue;
    }
    // a mapper may return several classes in one string
    for (const cls of entry.split(/\s+/)) {
      if (cls && !overridden.has(cls)) kept.push(cls);
    }
  }
  return kept;
}
