import type { ThemeDefaults, ThemeProps } from '../themeTypes';
import { withBothNames } from '../ui/props';
import { copyNode, mergeDefaults } from './deepMerge';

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

/** Copies only the changed nodes and their ancestors, so the base theme and its class caches stay as they are. */
export function withCustomization<T>(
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

/** Themes a component hands to its own parts, each made once: every Tooltip of a page gives its Popup the same one. */
export function createPartThemes() {
  const perParent = new WeakMap<ThemeProps, { from: readonly object[]; themes: Map<string, ThemeProps> }>();
  /**
   * @param from the parent theme's own defaults that go down; never an app's object, which it may edit in place
   * @param variant tells apart the themes one parent gives, such as a Menu's by its size
   */
  return (parent: ThemeProps, from: readonly object[], variant: string, customize: () => ThemeDefaults): ThemeProps => {
    const known = perParent.get(parent);
    const made = known && from.every((defaults, index) => defaults === known.from[index])
      ? known
      : { from, themes: new Map<string, ThemeProps>() };
    if (made !== known) perParent.set(parent, made);
    let theme = made.themes.get(variant);
    if (!theme) {
      theme = withCustomization(parent, customize(), 'defaults');
      made.themes.set(variant, theme);
    }
    return theme;
  };
}
