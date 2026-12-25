import React from 'react';
import * as library from '../../index';
import { ThemeProvider, defaultTheme, type ThemeProps } from '../../index';
import type { ThemeProviderProps } from '../themeTypes';
import { COMPONENTS, draw, drawComponent, drawThemeNode, firstOf, themeNodeOf, type UntypedProps } from './utils/everyComponent';
import { themeNodes } from '../../../e2e/fixtures/catalogue/model';

// A renamed on/off prop (propAliases.test.tsx) is also a name in a ThemeProvider: a default, an
// extra class, a field of a class mapper. An app that customized the old name must see its
// customization on a component written with the new one, and the other way round, and `false` in
// one name must switch off what the other name switched on.

// each test draws every component, or every theme node, several times
jest.setTimeout(60_000);

const RENAMED = [
  { old: 'desktopHide', new: 'laptopHide', category: 'hide', narrower: 'tabletHide' },
  { old: 'desktopShow', new: 'laptopShow', category: 'show', narrower: 'tabletShow' },
  { old: 'desktopStack', new: 'laptopStack', category: 'breakpoint', narrower: 'mobileStack' },
  { old: 'desktopWFull', new: 'laptopWFull', category: 'responsiveWidth', narrower: 'mobileWFull' },
  { old: 'flexNoWrap', new: 'flexNowrap', category: 'wrap', narrower: 'flexWrapReverse' },
];

type Customization = Pick<ThemeProviderProps, 'theme' | 'themeDefaults' | 'extraClasses' | 'themeOverride' | 'mergeStrategy'>;

/** `at('card.main', x)` is `{ card: { main: x } }`. */
const at = (path: string, value: unknown): never =>
  path.split('.').reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as never;

/** The node of a theme at a path, as data. */
type Node = { defaults: Record<string, unknown>; extraClasses: Record<string, string>; themes: Record<string, Record<string, Record<string, unknown>>> };
const nodeAt = (theme: ThemeProps, path: string): Node =>
  path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], theme) as Node;

const inside = (element: React.ReactElement, ...providers: Customization[]) => {
  const tree = providers.reduceRight((child, provider) => <ThemeProvider {...provider}>{child}</ThemeProvider>, element);
  const { html, warnings } = draw(tree);
  return [html, ...warnings].join('\n');
};

/** Every component with a node that reads the category, and what it draws under some providers. */
const readers = (category: string) => {
  const categories = new Map(themeNodes().map(node => [node.path, node.categories]));
  return COMPONENTS.filter(name => name !== 'PopupTrigger').map(name => ({ name, path: themeNodeOf(name) }))
    .filter(({ path }) => categories.get(path)!.includes(category));
};

describe.each(RENAMED)('$new and $old in a ThemeProvider', (r) => {
  const names = [r.old, r.new];

  it('themeDefaults in either name are the same default, and either name set to false turns it off', () => {
    const wrong: string[] = [];
    let changed = 0;
    for (const { name, path } of readers(r.category)) {
      const see = (provided: string, props: UntypedProps = {}) =>
        inside(drawComponent(name, props), { themeDefaults: at(path, { [provided]: true }) });
      const off = see(r.old, { [r.old]: false });
      if (see(r.old) === off) continue; // drawn by a part that does not read the default
      changed += 1;
      for (const provided of names) {
        if (see(provided) !== see(r.old)) wrong.push(`${name}: themeDefaults ${provided}`);
        for (const written of names) {
          if (see(provided, { [written]: false }) !== off) wrong.push(`${name}: themeDefaults ${provided}, ${written}={false}`);
          if (see(provided, { [written]: true }) !== see(r.old)) wrong.push(`${name}: themeDefaults ${provided}, ${written}`);
        }
        // a narrower prop on the element still replaces the default
        if (see(provided, { [r.narrower]: true }) !== see(r.old, { [r.narrower]: true })) wrong.push(`${name}: themeDefaults ${provided}, ${r.narrower}`);
      }
    }
    expect(firstOf(wrong)).toEqual([]);
    expect(changed).toBeGreaterThanOrEqual(9);
  });

  it('extraClasses in either name are added to a component written with the other', () => {
    const wrong: string[] = [];
    let changed = 0;
    for (const { name, path } of readers(r.category)) {
      const see = (provided: string, props: UntypedProps) =>
        inside(drawComponent(name, props), { extraClasses: at(path, { [provided]: 'my-extra' }) });
      const expected = see(r.old, { [r.old]: true });
      if (expected.includes('my-extra')) changed += 1; // Menu, Select and Tooltip draw no extra class for some of these
      for (const provided of names) {
        for (const written of names) {
          if (see(provided, { [written]: true }) !== expected) wrong.push(`${name}: extraClasses ${provided}, ${written}`);
        }
        if (see(provided, {}).includes('my-extra')) wrong.push(`${name}: extraClasses ${provided} without the prop`);
      }
    }
    expect(firstOf(wrong)).toEqual([]);
    expect(changed).toBeGreaterThanOrEqual(readers(r.category).length - 3);
  });

  it('a nested provider in one name changes what the provider around it set in the other', () => {
    const see = (outer: UntypedProps, inner: UntypedProps, strategy?: 'replace') =>
      inside(drawComponent('Row'), { themeDefaults: at('row', outer) }, { themeDefaults: at('row', inner), mergeStrategy: strategy });
    const on = see({ [r.old]: true }, {});
    const off = see({}, {});
    expect(on).not.toBe(off);
    const narrower = see({}, { [r.narrower]: true });
    expect(narrower).not.toBe(on);
    for (const outer of names) {
      expect(see({ [outer]: true }, {})).toBe(on);
      for (const inner of names) {
        expect(see({ [outer]: true }, { [inner]: false })).toBe(off);
        expect(see({ [outer]: false }, { [inner]: true })).toBe(on);
        expect(see({ [r.narrower]: true }, { [inner]: true })).toBe(on);
      }
      expect(see({ [outer]: true }, { [r.narrower]: true })).toBe(narrower);
      // a provider that overrides something else leaves the outer default as it was
      expect(inside(drawComponent('Row'), { themeDefaults: at('row', { [outer]: true }) }, { themeOverride: theme => theme })).toBe(on);
      // mergeStrategy="replace" starts from the built-in theme, whatever the outer name was
      expect(see({ [outer]: true }, { gap: true }, 'replace')).toBe(off);
      expect(see({ [outer]: false }, { [r.new]: true }, 'replace')).toBe(on);
    }
  });

  it('a nested provider\'s extraClasses in one name replace the outer ones in the other', () => {
    const see = (outer: string, inner: string, written: string) =>
      inside(drawComponent('Row', { [written]: true }), { extraClasses: at('row', { [outer]: 'outer-class' }) }, { extraClasses: at('row', { [inner]: 'inner-class' }) });
    const expected = see(r.old, r.old, r.old);
    expect(expected).toContain('inner-class');
    expect(expected).not.toContain('outer-class');
    for (const outer of names) for (const inner of names) for (const written of names) expect(see(outer, inner, written)).toBe(expected);
  });

  it.each(['themeOverride', 'theme'] as const)('defaults and extra classes written through %s cross names', (option) => {
    const see = (provided: string, value: boolean, props: UntypedProps, outer: UntypedProps = {}) => {
      const provider: Customization = option === 'theme'
        ? { theme: at('row', { defaults: { [provided]: value }, extraClasses: { [provided]: 'my-extra' } }) }
        : {
          themeOverride: (theme) => {
            const node = nodeAt(theme, 'row');
            node.defaults = { ...node.defaults, [provided]: value };
            node.extraClasses = { ...node.extraClasses, [provided]: 'my-extra' };
            return theme;
          },
        };
      return inside(drawComponent('Row', props), { themeDefaults: at('row', outer) }, provider);
    };
    const on = see(r.old, true, {});
    const off = see(r.old, true, { [r.old]: false });
    expect(on).toContain('my-extra');
    expect(off).not.toContain('my-extra');
    for (const provided of names) {
      expect(see(provided, true, {})).toBe(on);
      for (const other of names) {
        expect(see(provided, true, { [other]: false })).toBe(off);
        expect(see(provided, false, { [other]: true })).toBe(on);
        expect(see(provided, false, {}, { [other]: true })).toBe(off);
      }
    }
  });
});

describe('a class mapper field written in either name', () => {
  // the fields that hold the classes: `theme.row.themes.layout.hide.desktopHide` and so on
  const FIELDS = [
    { old: 'desktopHide', new: 'laptopHide', category: 'hide', mapper: ['layout', 'hide'], atLeast: 80 },
    { old: 'desktopShow', new: 'laptopShow', category: 'show', mapper: ['layout', 'hide'], atLeast: 80 },
    { old: 'desktopStack', new: 'laptopStack', category: 'breakpoint', mapper: ['size', 'breakpoint'], atLeast: 9 },
    { old: 'desktopWFull', new: 'laptopWFull', category: 'responsiveWidth', mapper: ['layout', 'width'], atLeast: 60 },
    { old: 'flexNoWrap', new: 'flexNowrap', category: 'wrap', mapper: ['layout', 'wrap'], atLeast: 35 },
  ];
  /** The mapper of a node that holds a field: most nodes keep it where Row does, some elsewhere. */
  const holding = (node: Node, field: string) =>
    Object.values(node.themes).flatMap(group => Object.values(group)).find(mapper => mapper && field in mapper);

  it.each(FIELDS)('$old and $new are one field of every theme node', (f) => {
    const wrong: string[] = [];
    let changed = 0;
    for (const { path } of themeNodes().filter(node => node.categories.includes(f.category))) {
      if (!holding(nodeAt(defaultTheme, path), f.old)) continue; // another node of the component emits the class
      const see = (field: string, written: string) => inside(drawThemeNode(path), {
        themeOverride: (theme) => {
          const node = nodeAt(theme, path);
          holding(node, f.old)![field] = 'my-class';
          node.defaults = { ...node.defaults, [written]: true };
          return theme;
        },
      });
      const expected = see(f.old, f.old);
      if (!expected.includes('my-class')) continue; // a part whose defaults its parent sets
      changed += 1;
      for (const field of [f.old, f.new]) for (const written of [f.old, f.new]) {
        if (see(field, written) !== expected) wrong.push(`${path}: field ${field}, prop ${written}`);
      }
    }
    expect(firstOf(wrong)).toEqual([]);
    expect(changed).toBeGreaterThanOrEqual(f.atLeast);
  });

  it.each(FIELDS)('adding to $old, or replacing it through a theme object, reaches $new', (f) => {
    const [group, slot] = f.mapper;
    const builtIn = nodeAt(defaultTheme, 'row').themes[group][slot][f.old] as string;
    expect(builtIn).toMatch(/\S/);
    for (const written of [f.old, f.new]) {
      const added = inside(drawComponent('Row', { [written]: true }), {
        themeOverride: (theme) => {
          const mapper = nodeAt(theme, 'row').themes[group][slot];
          mapper[f.old] = `${mapper[f.old] as string} my-class`;
          return theme;
        },
      });
      expect(added).toContain(`${builtIn} my-class`);
      const replaced = inside(drawComponent('Row', { [written]: true }), {
        theme: at('row', { themes: { [group]: { [slot]: { [f.old]: 'my-class' } } } }),
      });
      expect(replaced).toContain('my-class');
      expect(replaced.split(/[\s"]/)).not.toContain(builtIn);
    }
    // the shared default theme is left as it was
    expect(inside(drawComponent('Row', { [f.new]: true }), {})).not.toContain('my-class');
  });

  it('the line classes of a divided Row, written under the old name, reach laptopStack', () => {
    const see = (props: UntypedProps) => inside(drawComponent('Row', { divided: true, ...props }), {
      themeOverride: (theme) => {
        const mapper = nodeAt(theme, 'row').themes.layout.divided;
        mapper.desktopStackRow = 'my-line';
        mapper.desktopStackRowReverse = 'my-line-reversed';
        return theme;
      },
    });
    expect(see({ laptopStack: true })).toContain('my-line');
    expect(see({ laptopStack: true })).toBe(see({ desktopStack: true }));
    expect(see({ rowReverse: true, laptopStack: true })).toContain('my-line-reversed');
  });

  it('a mapper of the app\'s own reads the new name, whichever name was written', () => {
    const read = (props: UntypedProps, defaults: UntypedProps = {}) => {
      const seen: Record<string, unknown>[] = [];
      inside(drawComponent('Row', props), { themeDefaults: at('row', defaults) }, {
        themeOverride: (theme) => {
          const mapper = nodeAt(theme, 'row').themes.layout.hide as { getClasses(keys: Record<string, unknown>): string[] };
          const own = mapper.getClasses.bind(mapper);
          mapper.getClasses = (keys) => { seen.push({ ...keys }); return own(keys); };
          return theme;
        },
      });
      const { hide, show, breakpoint, responsiveWidth, wrap } = seen[seen.length - 1];
      return { hide, show, breakpoint, responsiveWidth, wrap };
    };
    const all = (index: 'old' | 'new') => Object.fromEntries(RENAMED.map(r => [r[index], true]));
    const resolved = Object.fromEntries(RENAMED.map(r => [r.category, r.new]));
    expect(read(all('old'))).toEqual(resolved);
    expect(read(all('new'))).toEqual(resolved);
    expect(read({}, all('old'))).toEqual(resolved);
    expect(read({}, all('new'))).toEqual(resolved);
  });
});

it('every renamed on/off prop is checked here (Field\'s radioGroup in propAliases-components.test.tsx)', () => {
  const { DeprecatedKeys = {} } = library as { DeprecatedKeys?: Record<string, string> };
  const renamed = Object.entries(DeprecatedKeys).filter(([, now]) => now !== 'radioGroup');
  expect(Object.fromEntries(renamed)).toEqual(Object.fromEntries(RENAMED.map(r => [r.old, r.new])));
});
