import { ComponentKeys, defaultTheme } from '../../../src';

/**
 * The library as data: every theme node of `defaultTheme` and the props its categories accept.
 * The catalogue builds its entries from this, so a new appearance, variant or state reaches every
 * sweep without a test naming it.
 */

/** A themed part of the library: `button.main`, `badge`, `checkbox.check`. */
export type ThemeNode = { path: string; categories: readonly string[]; defaults: Record<string, unknown> };

type ThemeLike = { tag: unknown; defaults: Record<string, unknown> };
const isTheme = (value: unknown): value is ThemeLike =>
  typeof value === 'object' && value !== null && 'tag' in value && 'defaults' in value;

/** The categories a theme reads. `ComponentTheme` keeps them private; the catalogue reads them
 *  as data (catalogue-coverage.test.ts fails if every node comes back empty). */
const categoriesOf = (theme: ThemeLike): readonly string[] =>
  (theme as unknown as { categories?: readonly string[] }).categories ?? [];

/** Every theme node in `defaultTheme`, depth first, with its path. */
export function themeNodes(): ThemeNode[] {
  const out: ThemeNode[] = [];
  const walk = (value: object, path: string) => {
    for (const [key, child] of Object.entries(value)) {
      const at = path ? `${path}.${key}` : key;
      if (isTheme(child)) out.push({ path: at, categories: categoriesOf(child), defaults: child.defaults });
      else if (typeof child === 'object' && child !== null) walk(child, at);
    }
  };
  walk(defaultTheme, '');
  return out;
}

export function themeNode(path: string): ThemeNode {
  const node = themeNodes().find(n => n.path === path);
  if (!node) throw new Error(`No theme node "${path}" in defaultTheme`);
  return node;
}

/** The appearances that paint (inheritAppearance draws the parent's, which the surfaces cover). */
export const APPEARANCES = ComponentKeys.appearance.filter(a => a !== 'inheritAppearance');
export const VARIANTS = ComponentKeys.variant;

/**
 * States the theme itself describes, by category: a node with the `disabled` category takes
 * `disabled`, and so on. A recipe adds the states that live in props or markup (checked, active,
 * open, current).
 */
export const THEME_STATES = { disabled: 'disabled', validity: 'invalid', readOnly: 'readOnly' } as const;

export type Axes = { appearances: readonly string[]; variants: readonly string[]; states: readonly string[] };

/** The props a node can be drawn with. */
export function axesOf(path: string): Axes {
  const node = themeNode(path);
  const has = (category: string) => node.categories.includes(category);
  return {
    appearances: has('appearance') ? APPEARANCES : [],
    variants: has('variant') ? VARIANTS : [],
    states: Object.entries(THEME_STATES).filter(([category]) => has(category)).map(([, state]) => state),
  };
}
