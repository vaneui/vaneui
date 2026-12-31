import '@testing-library/jest-dom';
import type React from 'react';
import { render } from '@testing-library/react';
import {
  Badge, Button, Card, ComponentKeys, DeprecatedKeys, Input, Row, Text, ThemeProvider, defaultTheme, type ComponentCategoryKey,
} from '../../index';
import { ComponentTheme } from '../ui/theme/common';
import { deepClone, mergeDefaults } from '../utils/deepMerge';
import { seeded, type Random } from './utils/seeded';

// What a theme resolves is kept for the next element, so each case here is resolved on a used theme and on a new copy.

type Props = Record<PropertyKey, unknown>;
type AnyTheme = ComponentTheme<{ className?: string; children?: React.ReactNode }, object>;
type Values = Record<string, unknown>;

const NODES: { path: string; theme: AnyTheme }[] = [];
const collect = (value: object, path: string) => {
  for (const [key, child] of Object.entries(value)) {
    const at = path ? `${path}.${key}` : key;
    if (child instanceof ComponentTheme) NODES.push({ path: at, theme: child as unknown as AnyTheme });
    else if (typeof child === 'object' && child !== null) collect(child, at);
  }
};
collect(defaultTheme, '');
const nodeAt = (path: string): AnyTheme => NODES.find(node => node.path === path)!.theme;

/** A copy with the same settings that has resolved nothing. The element it renders is not a part to copy. */
const unusedCopy = (theme: AnyTheme): AnyTheme => Object.assign(deepClone(theme), { tag: theme.tag });

type Result = { Tag: unknown; finalClasses: string; finalProps: Props; classList: string[]; warnings: string[] };

function resolve(theme: AnyTheme, props: Props): Result {
  const warnings: string[] = [];
  const { warn } = console;
  console.warn = (...args: unknown[]) => { warnings.push(args.join(' ')); };
  try {
    const { Tag, finalClasses, finalProps } = theme.getComponentConfig(props as never);
    return { Tag, finalClasses, finalProps: finalProps as Props, classList: theme.getClasses(props as never), warnings };
  } finally {
    console.warn = warn;
  }
}

const show = (value: unknown): string => {
  if (typeof value === 'symbol' || typeof value === 'function') return String(value).slice(0, 40);
  if (typeof value === 'object' && value !== null) {
    return `{${Reflect.ownKeys(value).map(key => `${String(key)}: ${show((value as Props)[key])}`).join(', ')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
};

/** What differs, in words; an attribute that is there as `undefined` is not one that is absent. */
function difference(actual: Result, expected: Result): string | undefined {
  if (actual.Tag !== expected.Tag) return `element ${show(actual.Tag)}, not ${show(expected.Tag)}`;
  if (actual.finalClasses !== expected.finalClasses) return `classes "${actual.finalClasses}", not "${expected.finalClasses}"`;
  for (const key of new Set([...Reflect.ownKeys(actual.finalProps), ...Reflect.ownKeys(expected.finalProps)])) {
    if (key in actual.finalProps !== key in expected.finalProps || !Object.is(actual.finalProps[key], expected.finalProps[key])) {
      return `props ${show(actual.finalProps)}, not ${show(expected.finalProps)}`;
    }
  }
  if (actual.classList.join('|') !== expected.classList.join('|')) return 'getClasses() differs';
  if (actual.warnings.join('|') !== expected.warnings.join('|')) return `warnings ${show(actual.warnings)}, not ${show(expected.warnings)}`;
  return undefined;
}

/** An app may do as it likes with what it is given. */
function editResult({ finalProps, classList }: Result) {
  for (const key of Reflect.ownKeys(finalProps)) finalProps[key] = 'edited';
  finalProps['data-edited'] = 'edited';
  classList.push('edited');
}

const reversed = (props: Props): Props => Object.fromEntries(
  Reflect.ownKeys(props).reverse().map(key => [key, props[key]])
) as Props;

const SYMBOL = Symbol('app');
const onClick = () => undefined;
const AppLink = () => null;

/** Every kind of value a theme key can be given; only `true` and `false` choose or turn off a key. */
const KEY_VALUES: readonly unknown[] = [true, false, undefined, null, 0, '', 1, 'true', 'false', NaN];

/** Attributes the theme writes too, or reads to write another. */
const APP_ATTRIBUTES: readonly Props[] = [
  { 'data-size': 'mine' }, { 'data-variant': 'mine' }, { 'data-appearance': 'mine' }, { 'data-status': 'mine' },
  { 'data-skeleton': 'mine' }, { 'data-disabled': 'mine' }, { 'data-readonly': 'mine' }, { 'data-responsive': 'mine' },
  { 'data-vane-type': 'mine' }, { 'aria-invalid': 'false' }, { 'aria-invalid': undefined }, { 'aria-invalid': 'spelling' },
  { 'aria-busy': false }, { 'aria-busy': undefined }, { 'aria-hidden': true }, { 'aria-hidden': 'true' }, { 'aria-hidden': 'false' },
  { 'aria-readonly': 'false' }, { 'aria-readonly': undefined }, { 'aria-disabled': true }, { inert: true }, { inert: undefined },
  { type: 'radio' }, { type: 'SUBMIT' }, { type: 'text' }, { type: undefined }, { href: '#x' }, { href: '' }, { href: undefined },
  { as: 'a' }, { as: 'section' }, { as: AppLink }, { as: undefined }, { as: null }, { tag: 'input' }, { tag: 'select' },
  { as: 'textarea', tag: 'a' }, { as: undefined, tag: 'fieldset' }, { target: '_blank', rel: 'me' }, { form: 'f', formAction: '/x' },
  { disabled: true }, { disabled: false }, { disabled: undefined }, { disabled: 'yes' }, { disabled: '' }, { disabled: 0 }, { disabled: null },
  { readOnly: true }, { readOnly: false }, { readOnly: undefined }, { readOnly: 'yes' }, { readOnly: 0 }, { readOnly: null },
  { invalid: true }, { invalid: false }, { skeleton: true }, { skeleton: false }, { id: 'one' }, { id: 'two' },
  { style: { color: 'red' } }, { onClick }, { [SYMBOL]: 'symbol' }, { children: 'text' }, { theme: 'x' }, {},
];

const CLASS_NAMES: readonly unknown[] = [
  undefined, '', ' ', 'mine', 'mine other', 'other mine', '  mine\n other ', 'px-8', 'px-8 mine', 'gap-2', 'text-sm', ['lg', 'px-8'].join(':'),
  'constructor', '__proto__', 'toString', null,
];

const keysOf = (theme: AnyTheme): string[] =>
  (theme as unknown as { categories: ComponentCategoryKey[] }).categories.flatMap(category => [...ComponentKeys[category]]);

const RENAMED = Object.entries(DeprecatedKeys).flatMap(([oldName, newName]) => [
  { [oldName]: true }, { [newName]: true }, { [oldName]: false }, { [newName]: false },
  { [newName]: undefined, [oldName]: true }, { [newName]: null, [oldName]: true }, { [newName]: false, [oldName]: true },
  { [newName]: true, [oldName]: false }, { [newName]: true, [oldName]: undefined },
]);

const ALWAYS: readonly Props[] = [
  {}, { lg: true }, { lg: undefined }, { sm: false }, { outline: false }, { primary: false }, { padding: false }, { noPadding: false },
  { borderT: true }, { borderT: true, borderB: true }, { borderB: true, borderT: true }, { borderT: true, noBorder: true }, { border: false },
  { marginT: true, marginB: true }, { marginT: true, marginB: false }, { inheritAppearance: true }, { danger: true, noInheritColor: true },
  { caption: true }, { caption: true, danger: true }, { caption: true, xs: false }, { caption: false }, { lead: true, label: true },
  { metric: true, fontBold: true }, { xs: true, lg: true }, { xs: true, lg: true, className: 'mine' }, {},
];

/** Props of an app for one theme: single keys with every value, then mixes of keys, attributes and class names. */
function propSets(theme: AnyTheme, random: Random, mixes: number): Props[] {
  const keys = keysOf(theme);
  const sets: Props[] = [...ALWAYS];
  for (let i = 0; i < 2; i++) {
    const key = random.pick(keys);
    const other = random.pick(keys);
    for (const value of KEY_VALUES) sets.push({ [key]: value }, { [other]: true, [key]: value });
  }
  sets.push(...RENAMED.filter((_, i) => (i + mixes) % 3 === 0 || random.chance(0.2)));
  for (let i = 0; i < mixes; i++) {
    const props: Props = {};
    for (let n = random.below(4); n > 0; n--) props[random.pick(keys)] = random.chance(0.7) ? true : random.pick(KEY_VALUES);
    if (random.chance(0.6)) Object.assign(props, random.pick(APP_ATTRIBUTES));
    if (random.chance(0.4)) Object.assign(props, random.pick(APP_ATTRIBUTES));
    if (random.chance(0.4)) props.className = random.pick(CLASS_NAMES);
    sets.push(props);
  }
  return sets;
}

const shuffled = <T,>(items: readonly T[], random: Random): T[] =>
  items.map(item => ({ item, at: random.next() })).sort((a, b) => a.at - b.at).map(({ item }) => item);

describe('a theme that has resolved many elements gives what a new copy gives', () => {
  it.each(NODES.map(({ path }, i) => [path, i] as const))('%s', (path, seed) => {
    const theme = nodeAt(path);
    const random = seeded(seed + 1);
    const sets = propSets(theme, random, 45).map(props => ({ props, expected: resolve(unusedCopy(theme), { ...props }) }));
    const wrong: string[] = [];
    // twice in another order, the second time with the names of each set turned round
    for (const [round, list] of [sets, shuffled(sets, random), shuffled(sets, random)].entries()) {
      for (const { props, expected } of list) {
        const given = Object.freeze(round === 2 ? reversed(props) : { ...props });
        const actual = resolve(theme, given);
        const differs = difference(actual, expected);
        if (differs) wrong.push(`${show(props)}: ${differs}`);
        editResult(actual);
      }
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });
});

describe('a theme whose settings change between two elements', () => {
  const DEFAULTS: readonly Values[] = [
    { lg: true }, { sm: false }, { danger: true, filled: true }, { outline: false }, { borderT: true, borderB: true }, { noBorder: true },
    { href: '#x' }, { as: 'section' }, { tag: 'section' }, { type: 'button' }, { disabled: true }, { readOnly: true }, { skeleton: true },
    { invalid: true }, { caption: true }, { lead: true }, { laptopHide: true }, { desktopHide: true }, { padding: false }, { className: 'x' },
  ];

  /** Writes to the extra classes a provider holds, keeping the object. */
  function editExtraClasses(extra: Values, keys: readonly string[], random: Random) {
    const key = random.pick(keys);
    if (random.chance(0.3)) delete extra[random.pick(Object.keys(extra).concat(key))];
    else extra[key] = random.pick(['extra', 'extra other', 'px-8', 'px-4 extra', '', undefined]);
  }

  it.each([
    'button.main', 'iconButton', 'badge', 'text', 'title', 'link', 'card.main', 'row', 'stack', 'section', 'input', 'checkbox.input',
    'navLink.root', 'menu.item', 'grid3', 'img', 'popup', 'field.label',
  ].filter(path => NODES.some(node => node.path === path)))('%s: its defaults replaced, its extra classes replaced or edited', (path) => {
    const random = seeded(path.length * 31 + path.charCodeAt(0));
    const theme = unusedCopy(nodeAt(path));
    const keys = keysOf(theme);
    const defaultsSeen: Values[] = [theme.defaults as Values];
    const wrong: string[] = [];

    for (let step = 0; step < 60; step++) {
      const change = random.below(5);
      if (change === 0) {
        theme.defaults = mergeDefaults(theme.defaults as Record<string, boolean>, random.pick(DEFAULTS) as Record<string, boolean>) as never;
        defaultsSeen.push(theme.defaults as Values);
      }
      // an earlier object, or a new one that holds the same
      if (change === 1) theme.defaults = random.pick(defaultsSeen) as never;
      if (change === 2) theme.defaults = { ...theme.defaults };
      if (change === 3) theme.extraClasses = { [random.pick(keys)]: random.pick(['extra', 'px-8', 'gap-2 extra']) } as never;
      if (change === 4) editExtraClasses(theme.extraClasses as Values, [...keys.slice(0, 5), 'sm', 'md', 'outline', 'primary', 'desktopHide'], random);

      const sets = [{}, { className: 'px-8 mine' }, ...propSets(theme, random, 3).slice(-3)];
      for (const props of sets) {
        const differs = difference(resolve(theme, { ...props }), resolve(unusedCopy(theme), { ...props }));
        if (differs) wrong.push(`step ${step}, defaults ${show(theme.defaults)}, extra ${show(theme.extraClasses)}, ${show(props)}: ${differs}`);
      }
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });

  it('reads the extra classes on every call, also when only their content changed', () => {
    const theme = unusedCopy(nodeAt('badge'));
    const extra: Values = { secondary: 'first' };
    theme.extraClasses = extra as never;
    const classes = () => resolve(theme, { className: 'mine' }).finalClasses.split(' ');
    expect(classes()).toEqual(expect.arrayContaining(['first', 'mine']));
    extra.secondary = 'second';
    expect(classes()).toContain('second');
    expect(classes()).not.toContain('first');
    extra.pill = 'third';
    expect(classes()).toEqual(expect.arrayContaining(['second', 'third']));
    delete extra.secondary;
    expect(classes()).not.toContain('second');
  });
});

describe('keys the caller works out for getClasses() stay the caller\'s own', () => {
  const EXTRA = { sm: 'extra-sm', lg: 'extra-lg', secondary: 'extra-secondary', danger: 'extra-danger', invalid: 'extra-invalid' };
  const themed = (path: string) => {
    const theme = unusedCopy(nodeAt(path));
    theme.extraClasses = { ...EXTRA } as never;
    return theme;
  };
  const extrasOf = (classes: readonly string[]) => classes.filter(name => name.startsWith('extra-')).sort();

  it('edited after the call, they change neither a later call nor an element', () => {
    const keys: Record<string, string> = { size: 'sm' };
    const theme = themed('badge');
    expect(extrasOf(theme.getClasses({}, keys))).toEqual(['extra-sm']);
    keys.size = 'lg';
    keys.appearance = 'danger';
    expect(extrasOf(theme.getClasses({}, { size: 'sm' }))).toEqual(['extra-sm']);
    expect(extrasOf(theme.getClasses({}, keys))).toEqual(['extra-danger', 'extra-lg']);
  });

  it.each(['badge', 'input'])('%s: all of them edited after the call, an element that resolves to the same is as on a new copy', path => {
    const theme = themed(path);
    const untouched = resolve(themed(path), {});
    const { categories, defaults } = theme as unknown as { categories: ComponentCategoryKey[]; defaults: Values };
    const keys: Record<string, string> = {};
    for (const category of categories) {
      const key = ComponentKeys[category].find(name => defaults[name] === true);
      if (key) keys[category] = key;
    }
    expect(theme.getClasses({}, keys)).toEqual(untouched.classList);
    Object.assign(keys, { size: 'lg', appearance: 'danger', validity: 'invalid', skeleton: 'skeleton' });
    expect(difference(resolve(theme, {}), untouched)).toBeUndefined();
  });

  it('inherited ones count like own ones, also for a later call with the same', () => {
    const inherited = Object.create({ size: 'sm' }) as Record<string, string>;
    const theme = themed('badge');
    expect(theme.getClasses({}, inherited)).toEqual(themed('badge').getClasses({}, { size: 'sm' }));
    expect(extrasOf(theme.getClasses({}, { size: 'sm' }))).toEqual(['extra-sm']);
  });
});

describe('extra classes and a className that could run together', () => {
  // whatever a cache puts between the two, a class may hold it too
  const BETWEEN = ['', ' ', '|', ':', ';', ',', '/', '-', '_', '.', '#', '@', '&', '+', '=', '~', '!', '*', '\n', '\t', '\0', '\u0001', '\u001f', '"', "'", '","', '][', 'undefined'];

  it.each(BETWEEN.map(between => [JSON.stringify(between), between]))('with %s in a class', (_name, between) => {
    const wrong: string[] = [];
    const cases: [extra: string | undefined, className: string | undefined][] = [
      [`a${between}b`, 'c'], ['a', `b${between}c`], [`a${between}b${between}c`, undefined], [undefined, `a${between}b${between}c`],
      [`a${between}b${between}c`, ''], [`a${between}`, `b${between}c`], ['a', `${between}b${between}c`],
      // the same, with classes that take each other's place
      ['px-8', `px-4${between}c`], ['px-8 px-4', `${between}c`], [`px-8 px-4${between}c`, ''], ['px-4', 'px-8'], ['px-4 px-8', undefined],
    ];
    for (const path of ['badge', 'section']) {
      const theme = unusedCopy(nodeAt(path));
      const key = path === 'badge' ? 'secondary' : 'md';
      for (const [extra, className] of [...cases, ...cases]) {
        theme.extraClasses = (extra === undefined ? {} : { [key]: extra }) as never;
        const differs = difference(resolve(theme, { className }), resolve(unusedCopy(theme), { className }));
        if (differs) wrong.push(`${path}, extra ${show(extra)}, className ${show(className)}: ${differs}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('the class a provider adds and the same class from the app change places without a mix-up', () => {
    const at = (extra: string, className: string) => {
      const { container, unmount } = render(
        <ThemeProvider extraClasses={{ badge: { secondary: extra } }}><Badge className={className}>New</Badge></ThemeProvider>
      );
      const classes = Array.from((container.firstChild as HTMLElement).classList);
      unmount();
      return classes.filter(name => name.startsWith('app-'));
    };
    expect(at('app-x', 'app-y app-z').sort()).toEqual(['app-x', 'app-y', 'app-z']);
    expect(at('app-x app-y', 'app-z').sort()).toEqual(['app-x', 'app-y', 'app-z']);
    expect(at('app-x', 'app-z').sort()).toEqual(['app-x', 'app-z']);
  });
});

describe('what an app sets on one element stays on it', () => {
  const second = (first: React.ReactElement, then: React.ReactElement): Element => {
    const { container } = render(<>{first}{then}</>);
    const last = container.lastElementChild!;
    return last.matches('[data-vane-type], input') ? last : last.querySelector('input, [data-vane-type]')!;
  };

  it('an attribute the theme writes as well', () => {
    expect(second(<Text data-appearance="mine">a</Text>, <Text>b</Text>)).not.toHaveAttribute('data-appearance');
    expect(second(<Button data-status="mine">a</Button>, <Button>b</Button>)).not.toHaveAttribute('data-status');
    expect(second(<Card data-disabled="mine">a</Card>, <Card>b</Card>)).not.toHaveAttribute('data-disabled');
    expect(second(<Card skeleton aria-busy={false}>a</Card>, <Card skeleton>b</Card>)).toHaveAttribute('aria-busy', 'true');
    expect(second(<Card skeleton aria-hidden>a</Card>, <Card skeleton>b</Card>)).not.toHaveAttribute('aria-hidden');
    expect(second(<Card skeleton inert={false}>a</Card>, <Card skeleton>b</Card>)).toHaveAttribute('inert');
  });

  it('the ARIA state of a field', () => {
    const input = (page: React.ReactElement) => Array.from(render(page).container.querySelectorAll('input')).pop()!;
    expect(input(<><Input invalid aria-invalid="false" /><Input invalid /></>)).toHaveAttribute('aria-invalid', 'true');
    expect(input(<><Input invalid /><Input /></>)).not.toHaveAttribute('aria-invalid');
    expect(input(<><Input readOnly aria-readonly="false" /><Input readOnly /></>)).toHaveAttribute('aria-readonly', 'true');
    expect(input(<><Input readOnly type="radio" /><Input readOnly /></>)).toHaveAttribute('aria-readonly', 'true');
    expect(input(<><Input readOnly /><Input readOnly type="radio" /></>)).not.toHaveAttribute('aria-readonly');
  });

  it('the element it renders, and the attributes that element takes', () => {
    expect(second(<Button href="#x">a</Button>, <Button type="submit">b</Button>).outerHTML).toMatch(/^<button (?!.*href)(?=.*type="submit")/);
    expect(second(<Button as="span" disabled>a</Button>, <Button disabled>b</Button>)).toBeDisabled();
    expect(second(<Row as="section">a</Row>, <Row>b</Row>).tagName).toBe('DIV');
  });

  it('a conflict of two props is told for each element that has it', () => {
    const { warnings } = resolve(nodeAt('badge'), { xs: true, lg: true });
    expect(warnings.join()).toContain('conflicting size props on <span>: xs, lg');
    expect(resolve(nodeAt('badge'), { xs: true, lg: true }).warnings).toEqual(warnings);
    expect(resolve(nodeAt('badge'), { xs: true }).warnings).toEqual([]);
  });
});

describe('a computed className does not fill the memory', () => {
  /** The largest Map written to while `work` runs. */
  function largestMapDuring(work: () => void): number {
    const written = new Set<Map<unknown, unknown>>();
    const { set } = Map.prototype;
    Map.prototype.set = function (this: Map<unknown, unknown>, key: unknown, value: unknown) {
      if (this !== written as unknown) written.add(this);
      return set.call(this, key, value);
    } as typeof set;
    try {
      work();
    } finally {
      Map.prototype.set = set;
    }
    return Math.max(0, ...Array.from(written, map => map.size));
  }

  // a class made of a name and a number, put together here: the browser tests' Tailwind build reads this file
  const computed = (i: number) => ['w', `[${i}px]`].join('-');
  const COUNT = 6000;

  it.each(['button.main', 'section'])('%s: what is kept stays small and every result stays right', (path) => {
    const theme = unusedCopy(nodeAt(path));
    theme.extraClasses = { md: 'extra', sm: 'extra' } as never;
    const wrong: string[] = [];
    const check = (i: number) => {
      const classes = resolve(theme, { className: computed(i), 'data-row': i, id: `row-${i}` }).finalClasses.split(' ');
      const widths = classes.filter(name => name.startsWith('w-['));
      if (widths.join() !== computed(i) || !classes.includes('extra')) wrong.push(`${i}: ${classes.join(' ')}`);
    };
    const largest = largestMapDuring(() => { for (let i = 0; i < COUNT; i++) check(i); });
    // the first ones again, long gone from any cache, then the last ones
    for (const i of [0, 1, 2, COUNT - 1, COUNT - 2, 0]) check(i);
    expect(wrong.slice(0, 3)).toEqual([]);
    expect(largest).toBeLessThan(COUNT / 2);
  });
});
