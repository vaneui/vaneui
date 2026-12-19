import { render } from '@testing-library/react';
import * as library from '../../index';
import { themeNodes, axesOf } from '../../../e2e/fixtures/catalogue/model';
import { RECIPES, EXEMPT, LINK_EXEMPT } from '../../../e2e/fixtures/catalogue/recipes';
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

  // A state the theme has no category for (SegmentedControl `readOnly`, Field `disabled`) lives in a
  // prop alone; the theme cannot list it, so a prop that changes what a component renders must be
  // one of the recipe's states, or no sweep ever sees it.
  it.each(recipes.map(([name]) => name))('draws every state prop that changes %s', (name) => {
    // Not a state: `readonly` and `disabled` passed through to an element the browser ignores them
    // on (a `<p>`, a `<div>`, `readonly` on a `<button>`), and the `data-*` mirror every component
    // writes for its boolean props, which no stylesheet rule reads on its own.
    const html = (flags: Record<string, boolean>) => {
      const { container, unmount } = render(<>{RECIPES[name].draw({ flags, state: null, label: 'Save changes', id: 'probe' })}</>);
      container.querySelectorAll('[data-disabled], [data-readonly], [data-invalid]').forEach(el => {
        for (const a of ['data-disabled', 'data-readonly', 'data-invalid']) el.removeAttribute(a);
      });
      container.querySelectorAll('[readonly], [disabled]').forEach(el => {
        if (!el.matches('input, select, textarea, button, fieldset, optgroup, option')) el.removeAttribute('disabled');
        if (!el.matches('input, textarea')) el.removeAttribute('readonly');
      });
      // ids from useId differ from one render to the next
      const out = container.innerHTML.replace(/[:«\u00ab]r[0-9a-z]+[:»\u00bb]/g, 'ID');
      unmount();
      return out;
    };
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const base = html({});
      const drawn = new Set(entriesOf(name).map(e => e.state));
      const missing = ['disabled', 'invalid', 'readOnly'].filter(state => html({ [state]: true }) !== base && !drawn.has(state));
      expect(missing).toEqual([]);
    } finally {
      spy.mockRestore();
      warn.mockRestore();
    }
  });

  // A component that turns into a link with `href` can paint its own tints under the pointer as a
  // link: a linked Badge, Chip or Card tints itself on hover. The sweeps only see what a recipe
  // draws, so a recipe that draws it without `href` never hovers that link (the catalogue drew no
  // linked Badge, Chip or Card while their tints on a fill were being fixed). Each such node is
  // drawn as a link by some recipe, or LINK_EXEMPT says why not.
  it('draws as a link every component that turns into one with href, or says why not', () => {
    type Linkable = { getTag(props: Record<string, unknown>): unknown; base: string; defaults: object };
    const isTheme = (value: unknown): value is Linkable =>
      typeof value === 'object' && value !== null && 'getTag' in value && 'base' in value && 'defaults' in value;
    const linkable: { path: string; vane: string }[] = [];
    const walk = (value: object, path: string) => {
      for (const [key, child] of Object.entries(value)) {
        const at = path ? `${path}.${key}` : key;
        if (isTheme(child)) {
          const vane = child.base.split(/\s+/).find(c => c.startsWith('vane-'));
          if (vane && child.getTag({ href: '#x' }) === 'a' && child.getTag({}) !== 'a') linkable.push({ path: at, vane });
        } else if (typeof child === 'object' && child !== null) walk(child, at);
      }
    };
    walk(library.defaultTheme, '');
    // the badge, chip, card, navLink, menu item and breadcrumb item at least
    expect(linkable.length).toBeGreaterThan(5);
    const drawnAsLinks = new Set<string>();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      for (const [, recipe] of recipes) {
        const { container, unmount } = render(<>{recipe.draw({ flags: {}, state: null, label: 'Save changes', id: 'probe' })}</>);
        container.querySelectorAll('a[href]').forEach(a => a.classList.forEach(c => drawnAsLinks.add(c)));
        unmount();
      }
    } finally {
      warn.mockRestore();
    }
    const missing = linkable.filter(n => !drawnAsLinks.has(n.vane) && !(n.path in LINK_EXEMPT)).map(n => n.path);
    expect(missing).toEqual([]);
    // and the list names nothing that has a recipe or does not become a link
    const stale = Object.keys(LINK_EXEMPT).filter(path => !linkable.some(n => n.path === path && !drawnAsLinks.has(n.vane)));
    expect(stale).toEqual([]);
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
