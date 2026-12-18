import { render } from '@testing-library/react';
import * as library from '../../index';
import { themeNodes, axesOf } from '../../../e2e/fixtures/catalogue/model';
import { RECIPES, EXEMPT } from '../../../e2e/fixtures/catalogue/recipes';
import { entriesOf, keyOf } from '../../../e2e/fixtures/catalogue/CatalogueFixtures';

// The e2e catalogue (e2e/fixtures/catalogue) draws every component in every appearance, variant and
// state, and catalogue.spec.ts runs every sweep over it: light, dark, fills, forced colors, print,
// right to left and a phone. Its entries come from the theme, so this test makes sure nothing falls
// out of it: every exported component and every theme node is drawn by a recipe, or is exempt with
// a reason. A new component fails here until it has a recipe.

const isComponent = (name: string, value: unknown) =>
  /^[A-Z]/.test(name) && (typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value));

const exportedComponents = Object.entries(library).filter(([name, value]) => isComponent(name, value)).map(([name]) => name);
const recipes = Object.entries(RECIPES);

describe('the catalogue draws the whole library', () => {
  it('reads the categories of every theme node', () => {
    const nodes = themeNodes();
    expect(nodes.length).toBeGreaterThan(80);
    const empty = nodes.filter(n => n.categories.length === 0).map(n => n.path);
    expect(empty).toEqual([]);
  });

  it('has a recipe for every exported component, or a reason to skip it', () => {
    const drawn = new Set(recipes.flatMap(([, r]) => r.components));
    const missing = exportedComponents.filter(name => !drawn.has(name) && !(name in EXEMPT));
    expect(missing).toEqual([]);
  });

  it('draws every theme node, or says why not', () => {
    const drawn = new Set(recipes.flatMap(([, r]) => [r.node, ...(r.parts ?? [])]));
    const missing = themeNodes().map(n => n.path).filter(path => !drawn.has(path) && !(path in EXEMPT));
    expect(missing).toEqual([]);
  });

  it('names only components and theme nodes that exist', () => {
    const paths = new Set(themeNodes().map(n => n.path));
    const unknown = [
      ...recipes.flatMap(([name, r]) => [r.node, ...(r.parts ?? [])].filter(p => !paths.has(p)).map(p => `${name}: ${p}`)),
      ...recipes.flatMap(([name, r]) => r.components.filter(c => !exportedComponents.includes(c)).map(c => `${name}: ${c}`)),
      ...Object.keys(EXEMPT).filter(key => !paths.has(key) && !exportedComponents.includes(key)),
    ];
    expect(unknown).toEqual([]);
  });

  it('gives every component the appearances, variants and states its theme accepts', () => {
    const button = entriesOf('button');
    // 9 appearances (8 and the default) x 4 variants (3 and the default) x 3 states (base, disabled, loading)
    expect(button).toHaveLength(9 * 4 * 3);
    expect(axesOf('input').states).toEqual(expect.arrayContaining(['disabled', 'invalid', 'readOnly']));
    expect(new Set(button.map(keyOf)).size).toBe(button.length);
  });

  // a recipe that throws or warns would take every sweep's page down, so each draws cleanly here
  it.each(recipes.map(([name]) => name))('draws %s in every entry without a warning', (name) => {
    const errors: unknown[] = [];
    const spy = jest.spyOn(console, 'error').mockImplementation((...args) => { errors.push(args[0]); });
    const warn = jest.spyOn(console, 'warn').mockImplementation((...args) => { errors.push(args[0]); });
    try {
      for (const entry of entriesOf(name)) {
        const flags: Record<string, boolean> = {};
        if (entry.appearance) flags[entry.appearance] = true;
        if (entry.variant) flags[entry.variant] = true;
        if (entry.state && ['disabled', 'invalid', 'readOnly'].includes(entry.state)) flags[entry.state] = true;
        const { container, unmount } = render(<>{RECIPES[name].draw({ flags, state: entry.state, label: 'Save changes', id: keyOf(entry) })}</>);
        expect(container.firstElementChild).not.toBeNull();
        unmount();
      }
    } finally {
      spy.mockRestore();
      warn.mockRestore();
    }
    expect(errors).toEqual([]);
  });
});
