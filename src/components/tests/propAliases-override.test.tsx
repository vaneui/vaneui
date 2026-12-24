import React from 'react';
import { render } from '@testing-library/react';
import { Field, Radio, Row, ThemeProvider, defaultTheme, useTheme, type ThemeProps } from '../../index';
import type { ThemeProviderProps } from '../themeTypes';
import { COMPONENTS, draw, drawComponent, firstOf, themeNodeOf, type UntypedProps } from './utils/everyComponent';
import { themeNodes } from '../../../e2e/fixtures/catalogue/model';

// A `themeOverride` is the app's own code, and so is a component that calls `useTheme()`: they read
// what the providers around them set, add to it, delete it, or spread it into a new object. All of
// that was written with the old name of a renamed on/off prop, against a theme that held the old name.
// Here it runs under both names, in every mix of who writes which one. Each expected result is what
// 1.16.1 gives with the old name alone. propAliases-theme.test.tsx holds the plain customizations.

// each test draws a page for every mix of the names
jest.setTimeout(60_000);

type Values = Record<string, unknown>;
type Slot = 'defaults' | 'extraClasses';
/** A component's theme, as an override sees it. */
type Node = Record<Slot, Values> & { withDefaults(defaults: Values): Node };
type Provided = Omit<ThemeProviderProps, 'children'>;
type Override = NonNullable<Provided['themeOverride']>;

const parentOf = (theme: ThemeProps, path: string) =>
  path.split('.').slice(0, -1).reduce<unknown>((node, key) => (node as Values)[key], theme) as Record<string, Node>;
const lastOf = (path: string) => path.split('.').pop()!;
const nodeAt = (theme: ThemeProps, path: string): Node => parentOf(theme, path)[lastOf(path)];
const replaceNode = (theme: ThemeProps, path: string, node: Node) => { parentOf(theme, path)[lastOf(path)] = node; };
/** `at('card.main', x)` is `{ card: { main: x } }`. */
const at = (path: string, value: unknown): never =>
  path.split('.').reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as never;

const under = (providers: readonly Provided[], child: React.ReactElement) =>
  providers.reduceRight((inner, provider) => <ThemeProvider {...provider}>{inner}</ThemeProvider>, child);
/** What `useTheme()` returns under these providers. */
const themeUnder = (...providers: Provided[]): ThemeProps => {
  let theme: ThemeProps | null = null;
  const Probe = () => { theme = useTheme(); return null; };
  draw(under(providers, <Probe />));
  return theme!;
};

// ---- the ways an app's override edits a component's theme ----

type Write = (theme: ThemeProps, path: string, slot: Slot, values: Values) => void;
type Remove = (theme: ThemeProps, path: string, slot: Slot, name: string) => void;

/** Rebuilt by `withDefaults`, which starts without extra classes: the app carries them over. */
const rebuilt = (node: Node, slot: Slot, values: Values): Node => {
  const next = node.withDefaults(slot === 'defaults' ? values : node.defaults);
  next.extraClasses = slot === 'extraClasses' ? values : node.extraClasses;
  return next;
};
const without = (values: Values, name: string): Values => {
  const { [name]: _removed, ...rest } = values;
  return rest;
};

const WRITE: Record<string, Write> = {
  'in place': (theme, path, slot, values) => {
    for (const [name, value] of Object.entries(values)) nodeAt(theme, path)[slot][name] = value;
  },
  'in a spread copy': (theme, path, slot, values) => {
    const node = nodeAt(theme, path);
    node[slot] = { ...node[slot], ...values };
  },
  'withDefaults': (theme, path, slot, values) => {
    const node = nodeAt(theme, path);
    replaceNode(theme, path, rebuilt(node, slot, { ...node[slot], ...values }));
  },
};

const REMOVE: Record<string, Remove> = {
  'delete': (theme, path, slot, name) => { delete nodeAt(theme, path)[slot][name]; },
  'undefined in place': (theme, path, slot, name) => WRITE['in place'](theme, path, slot, { [name]: undefined }),
  'undefined in a spread copy': (theme, path, slot, name) => WRITE['in a spread copy'](theme, path, slot, { [name]: undefined }),
  'a copy without it': (theme, path, slot, name) => {
    const node = nodeAt(theme, path);
    node[slot] = without(node[slot], name);
  },
  'withDefaults and undefined': (theme, path, slot, name) => WRITE.withDefaults(theme, path, slot, { [name]: undefined }),
  'withDefaults without it': (theme, path, slot, name) => {
    const node = nodeAt(theme, path);
    replaceNode(theme, path, rebuilt(node, slot, without(node[slot], name)));
  },
};

const editing = (edit: (theme: ThemeProps) => void): Override => theme => { edit(theme); return theme; };

/** The places that hand an override its values: providers around it, or the `theme` prop next to it. */
const plain = (slot: Slot, path: string, values: Values): Provided =>
  ({ [slot === 'defaults' ? 'themeDefaults' : 'extraClasses']: at(path, values) });
const GIVEN: Record<string, (slot: Slot, path: string, values: Values, themeOverride: Override) => Provided[]> = {
  'the provider around it': (slot, path, values, themeOverride) => [plain(slot, path, values), { themeOverride }],
  'the theme prop next to it': (slot, path, values, themeOverride) => [{ theme: at(path, { [slot]: values }), themeOverride }],
  'the theme prop around it': (slot, path, values, themeOverride) => [{ theme: at(path, { [slot]: values }) }, { themeOverride }],
  'an override around it': (slot, path, values, themeOverride) =>
    [{ themeOverride: editing(theme => WRITE['in place'](theme, path, slot, values)) }, { themeOverride }],
};

// ---- the renamed props, and what each one shows on the page ----

type Seen = { classes: string[]; html: string };
type Pair = {
  old: string;
  new: string;
  /** another prop of the same choice, listed after the renamed one in ComponentKeys but for `radioGroup` */
  other: string;
  /** the choice it belongs to, as the theme nodes name it */
  category: string;
  path: string;
  draw: (props: UntypedProps) => React.ReactElement;
  /** whether the page shows the renamed prop, and the other one */
  shows: (seen: Seen) => { renamed: boolean; other: boolean };
};

const onRow = (category: string, old: string, now: string, other: string, renamedClass: string, otherClass: string): Pair => ({
  old, new: now, other, category, path: 'row',
  draw: props => <Row {...props} />,
  shows: ({ classes }) => ({ renamed: classes.includes(renamedClass), other: classes.includes(otherClass) }),
});
const ROW_PAIRS: Pair[] = [
  onRow('breakpoint', 'desktopStack', 'laptopStack', 'tabletStack', 'max-desktop:flex-col', 'max-tablet:flex-col'),
  onRow('hide', 'desktopHide', 'laptopHide', 'tabletHide', 'max-desktop:hidden', 'max-tablet:hidden'),
  onRow('show', 'desktopShow', 'laptopShow', 'mobileShow', 'desktop:hidden', 'mobile:hidden'),
  onRow('responsiveWidth', 'desktopWFull', 'laptopWFull', 'mobileWFull', 'max-desktop:w-full', 'max-mobile:w-full'),
  onRow('wrap', 'flexNoWrap', 'flexNowrap', 'flexWrapReverse', 'flex-nowrap', 'flex-wrap-reverse'),
];
const PAIRS: Pair[] = [...ROW_PAIRS, {
  old: 'radiogroup', new: 'radioGroup', other: 'switch', category: 'control', path: 'field.main',
  draw: props => <Field label="Plan" {...props}><Radio value="a" /></Field>,
  shows: ({ html }) => ({ renamed: html.includes('role="radiogroup"'), other: html.includes('role="switch"') }),
}];

/** Both names of a pair, in the order an app may have moved: the old one first. */
const namesOf = (pair: Pair): string[] => [pair.old, pair.new];

const see = (pair: Pair, providers: readonly Provided[], props: UntypedProps = {}): Seen => {
  const { html, warnings } = draw(under(providers, pair.draw(props)));
  expect(warnings).toEqual([]);
  return { html, classes: (/class="([^"]*)"/.exec(html)?.[1] ?? '').split(/\s+/) };
};
/** 'renamed', 'other', 'both' or 'neither': which of the two props the page shows. */
const shown = (pair: Pair, providers: readonly Provided[], props?: UntypedProps): string => {
  const { renamed, other } = pair.shows(see(pair, providers, props));
  return renamed ? (other ? 'both' : 'renamed') : (other ? 'other' : 'neither');
};
/** The app's own classes on a Row (the test's all start with `my-`, and `undefined` is a broken one). */
const mine = (pair: Pair, providers: readonly Provided[], written: string): string =>
  see(pair, providers, { [written]: true }).classes.filter(c => c.startsWith('my-') || c === 'undefined').join(' ');

/** Collects the mixes in which a rule does not hold, to name them all at once. */
const mixes = () => {
  const wrong: string[] = [];
  return {
    expect: (mix: string, got: unknown, wanted: unknown) => {
      if (JSON.stringify(got) !== JSON.stringify(wanted)) wrong.push(`${mix}: ${JSON.stringify(got)}, not ${JSON.stringify(wanted)}`);
    },
    allHold: () => expect(firstOf(wrong)).toEqual([]),
  };
};

describe.each(PAIRS)('a themeOverride and the default $old or $new', (pair) => {
  const names = namesOf(pair);

  it('removes the one it was given, by a delete, an undefined or a copy without it', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) {
      rule.expect(`${outer} from ${source}, kept`, shown(pair, given('defaults', pair.path, { [outer]: true }, theme => theme)), 'renamed');
      for (const [way, remove] of Object.entries(REMOVE)) for (const name of names) {
        const themeOverride = editing(theme => remove(theme, pair.path, 'defaults', name));
        rule.expect(`${outer} from ${source}, ${way}: ${name}`, shown(pair, given('defaults', pair.path, { [outer]: true }, themeOverride)), 'neither');
      }
    }
    rule.allHold();
  });

  it('turns off the one it was given, and turns it back on', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) {
      for (const [way, write] of Object.entries(WRITE)) for (const name of names) for (const value of [true, false]) {
        const themeOverride = editing(theme => write(theme, pair.path, 'defaults', { [name]: value }));
        rule.expect(`${outer}=${!value} from ${source}, ${name}=${value} ${way}`,
          shown(pair, given('defaults', pair.path, { [outer]: !value }, themeOverride)), value ? 'renamed' : 'neither');
      }
    }
    rule.allHold();
  });

  it('replaces another choice it was given', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const [way, write] of Object.entries(WRITE)) for (const name of names) {
      const themeOverride = editing(theme => write(theme, pair.path, 'defaults', { [pair.other]: false, [name]: true }));
      rule.expect(`${pair.other} from ${source}, ${name} ${way}`,
        shown(pair, given('defaults', pair.path, { [pair.other]: true }, themeOverride)), 'renamed');
    }
    // and the other way round
    for (const [way, write] of Object.entries(WRITE)) for (const outer of names) for (const name of names) {
      const themeOverride = editing(theme => write(theme, pair.path, 'defaults', { [name]: false, [pair.other]: true }));
      rule.expect(`${outer}, then ${name}=false and ${pair.other} ${way}`,
        shown(pair, [plain('defaults', pair.path, { [outer]: true }), { themeOverride }]), 'other');
    }
    rule.allHold();
  });

  it('goes by the new name when it writes both, in either order', () => {
    const rule = mixes();
    for (const [way, write] of Object.entries(WRITE)) for (const value of [true, false]) {
      for (const values of [{ [pair.old]: !value, [pair.new]: value }, { [pair.new]: value, [pair.old]: !value }]) {
        const themeOverride = editing(theme => write(theme, pair.path, 'defaults', values));
        rule.expect(`${JSON.stringify(values)} ${way}`, shown(pair, [{ themeOverride }]), value ? 'renamed' : 'neither');
        // a true that was there before cannot be told from one the override writes again
        if (value) continue;
        for (const outer of names) {
          rule.expect(`${outer} around it, ${JSON.stringify(values)} ${way}`,
            shown(pair, [plain('defaults', pair.path, { [outer]: true }), { themeOverride }]), 'neither');
        }
      }
    }
    rule.allHold();
  });

  it('can start over with an object of its own, whatever it was given', () => {
    // unlike a copy, an object the app writes out holds the names it wrote and nothing else: a name
    // that is missing from it was not removed from a copy
    const own: Values = { ...nodeAt(defaultTheme, pair.path).defaults };
    const rule = mixes();
    const starting: Record<string, (theme: ThemeProps, values: Values) => void> = {
      'a new object': (theme, values) => { nodeAt(theme, pair.path).defaults = values; },
      'withDefaults': (theme, values) => replaceNode(theme, pair.path, nodeAt(theme, pair.path).withDefaults(values)),
    };
    for (const [way, start] of Object.entries(starting)) for (const outer of names) for (const given of [true, false]) {
      const around = plain('defaults', pair.path, { [outer]: given });
      const draws = (values: Values) => shown(pair, [around, { themeOverride: editing(theme => start(theme, { ...own, ...values })) }]);
      for (const name of names) {
        rule.expect(`${outer}=${given}, ${way} with ${name}`, draws({ [name]: true }), 'renamed');
        rule.expect(`${outer}=${given}, ${way} with ${name}=false`, draws({ [name]: false }), 'neither');
        // the same override in two nested providers
        const twice: Provided = { themeOverride: editing(theme => start(theme, { ...own, [name]: true })) };
        rule.expect(`${outer}=${given}, ${way} with ${name}, twice`, shown(pair, [around, twice, twice]), 'renamed');
      }
      rule.expect(`${outer}=${given}, ${way} without it`, draws({}), 'neither');
    }
    rule.allHold();
  });

  it('leaves the one it was given alone when it changes something else', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) for (const [way, write] of Object.entries(WRITE)) {
      const themeOverride = editing(theme => write(theme, pair.path, 'defaults', { lg: true }));
      rule.expect(`${outer} from ${source}, lg ${way}`, shown(pair, given('defaults', pair.path, { [outer]: true }, themeOverride)), 'renamed');
      rule.expect(`${outer}=false from ${source}, lg ${way}`, shown(pair, given('defaults', pair.path, { [outer]: false }, themeOverride)), 'neither');
    }
    rule.allHold();
  });

  it('reads the same value under both names', () => {
    const rule = mixes();
    for (const slot of ['defaults', 'extraClasses'] as const) for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) {
      for (const value of slot === 'defaults' ? [true, false] : ['my-class']) {
        let read: unknown[] = [];
        const themeOverride = editing((theme) => {
          const node = nodeAt(theme, pair.path);
          const copy = { ...node[slot] };
          read = names.flatMap(name => [node[slot][name], copy[name]]);
        });
        see(pair, given(slot, pair.path, { [outer]: value }, themeOverride));
        rule.expect(`${slot} ${outer} from ${source}`, read, read.map(() => value));
      }
    }
    // a default in the same choice turns this one off, which reads as false
    let read: unknown[] = [];
    see(pair, [plain('defaults', pair.path, { [pair.other]: true }), { themeOverride: editing((theme) => { read = names.map(name => nodeAt(theme, pair.path).defaults[name]); }) }]);
    rule.expect(`defaults ${pair.other}`, read, names.map(() => false));
    rule.allHold();
  });
});

describe.each(ROW_PAIRS)('a themeOverride and the extra class of $old or $new', (pair) => {
  const names = namesOf(pair);

  it('adds to the one it was given', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) for (const [way, write] of Object.entries(WRITE)) {
      for (const read of names) for (const name of names) {
        const themeOverride = editing(theme => write(theme, 'row', 'extraClasses', { [name]: `${nodeAt(theme, 'row').extraClasses[read] as string} my-own` }));
        const providers = given('extraClasses', 'row', { [outer]: 'my-outer' }, themeOverride);
        for (const prop of names) {
          rule.expect(`${outer} from ${source}, ${name} = ${read} and more ${way}, <Row ${prop}>`, mine(pair, providers, prop), 'my-outer my-own');
        }
      }
    }
    rule.allHold();
  });

  it('replaces or removes the one it was given', () => {
    const rule = mixes();
    for (const [source, given] of Object.entries(GIVEN)) for (const outer of names) for (const name of names) {
      const providers = (edit: (theme: ThemeProps) => void) => given('extraClasses', 'row', { [outer]: 'my-outer' }, editing(edit));
      for (const [way, write] of Object.entries(WRITE)) {
        rule.expect(`${outer} from ${source}, ${name} replaced ${way}`, mine(pair, providers(theme => write(theme, 'row', 'extraClasses', { [name]: 'my-own' })), pair.old), 'my-own');
        rule.expect(`${outer} from ${source}, ${name} emptied ${way}`, mine(pair, providers(theme => write(theme, 'row', 'extraClasses', { [name]: '' })), pair.old), '');
      }
      for (const [way, remove] of Object.entries(REMOVE)) {
        rule.expect(`${outer} from ${source}, ${way}: ${name}`, mine(pair, providers(theme => remove(theme, 'row', 'extraClasses', name)), pair.old), '');
      }
    }
    rule.allHold();
  });

  it('can start over with an object of its own, whatever it was given', () => {
    const rule = mixes();
    for (const outer of names) {
      const draws = (values: Values) => mine(pair, [plain('extraClasses', 'row', { [outer]: 'my-outer' }), {
        themeOverride: editing((theme) => { nodeAt(theme, 'row').extraClasses = values; }),
      }], pair.old);
      for (const name of names) {
        rule.expect(`${outer}, a new object with ${name}`, draws({ [name]: 'my-own' }), 'my-own');
        rule.expect(`${outer}, a new object with ${name}, the same class`, draws({ [name]: 'my-outer' }), 'my-outer');
      }
      rule.expect(`${outer}, an empty object`, draws({}), '');
    }
    rule.allHold();
  });

  it('goes by the new name when it writes both, in either order', () => {
    const rule = mixes();
    const both = [{ [pair.old]: 'my-old', [pair.new]: 'my-new' }, { [pair.new]: 'my-new', [pair.old]: 'my-old' }];
    for (const [way, write] of Object.entries(WRITE)) for (const values of both) {
      const themeOverride = editing(theme => write(theme, 'row', 'extraClasses', values));
      for (const around of [[], ...names.map(outer => [plain('extraClasses', 'row', { [outer]: 'my-outer' })])]) {
        rule.expect(`${JSON.stringify([...around, values])} ${way}`, mine(pair, [...around, { themeOverride }], pair.old), 'my-new');
      }
    }
    rule.allHold();
  });
});

describe('overrides that build on each other', () => {
  /** Every way to give the names of a pair to a number of steps. */
  const spelled = (pair: Pair, steps: number): string[][] =>
    Array.from({ length: steps }).reduce<string[][]>(all => all.flatMap(done => namesOf(pair).map(name => [...done, name])), [[]]);
  const add = (name: string, own: string, write: Write): Provided => ({
    themeOverride: editing(theme => write(theme, 'row', 'extraClasses', { [name]: `${nodeAt(theme, 'row').extraClasses[name] as string} ${own}` })),
  });

  it.each(ROW_PAIRS)('three providers deep, each adds to the class of $old or $new', (pair) => {
    const rule = mixes();
    for (const [way, write] of Object.entries(WRITE)) for (const [first, second, third, prop] of spelled(pair, 4)) {
      const providers = [plain('extraClasses', 'row', { [first]: 'my-one' }), add(second, 'my-two', write), add(third, 'my-three', write)];
      rule.expect(`${first}, ${second}, ${third} ${way}, <Row ${prop}>`, mine(pair, providers, prop), 'my-one my-two my-three');
    }
    rule.allHold();
  });

  it.each(PAIRS)('three providers deep, each changes the default of $old or $new', (pair) => {
    const rule = mixes();
    const set = (name: string, value: unknown, write: Write): Provided =>
      ({ themeOverride: editing(theme => write(theme, pair.path, 'defaults', { [name]: value })) });
    for (const [way, write] of Object.entries(WRITE)) for (const [first, second, third] of spelled(pair, 3)) {
      const on = plain('defaults', pair.path, { [first]: true });
      const mix = `${first}, ${second}, ${third} ${way}`;
      const remove: Provided = { themeOverride: editing(theme => REMOVE.delete(theme, pair.path, 'defaults', second)) };
      rule.expect(`${mix}: on, removed, on`, shown(pair, [on, remove, set(third, true, write)]), 'renamed');
      rule.expect(`${mix}: on, off, untouched`, shown(pair, [on, set(second, false, write), { themeDefaults: { button: { main: { [third]: true } } } }]), 'neither');
      rule.expect(`${mix}: on, off, on`, shown(pair, [on, set(second, false, write), set(third, true, write)]), 'renamed');
      rule.expect(`${mix}: on, on, off in themeDefaults`, shown(pair, [on, set(second, true, write), plain('defaults', pair.path, { [third]: false })]), 'neither');
      rule.expect(`${mix}: off, on, removed`, shown(pair, [plain('defaults', pair.path, { [first]: false }), set(second, true, write),
        { themeOverride: editing(theme => REMOVE['a copy without it'](theme, pair.path, 'defaults', third)) }]), 'neither');
      // the prop on the element has the last word
      rule.expect(`${mix}: on, off, <Row ${third}>`, shown(pair, [on, set(second, false, write)], { [third]: true }), 'renamed');
      rule.expect(`${mix}: off, on, <Row ${third}={false}>`, shown(pair, [plain('defaults', pair.path, { [first]: false }), set(second, true, write)], { [third]: false }), 'neither');
    }
    rule.allHold();
  });

  it.each(ROW_PAIRS)('a condition on $old or $new decides as before', (pair) => {
    // the override only reads the prop, to add a class of its own while it is on
    const addsWhenOn = (name: string): Provided => ({
      themeOverride: editing((theme) => { if (nodeAt(theme, 'row').defaults[name]) nodeAt(theme, 'row').extraClasses.md = 'my-own'; }),
    });
    const rule = mixes();
    for (const [outer, read] of spelled(pair, 2)) for (const value of [true, false]) {
      rule.expect(`${outer}=${value}, read as ${read}`,
        see(pair, [plain('defaults', 'row', { [outer]: value }), addsWhenOn(read)]).classes.includes('my-own'), value);
    }
    rule.allHold();
  });

  it('works as an app writes it, with either name in TypeScript', () => {
    const { html, warnings } = draw(
      <ThemeProvider themeDefaults={{ row: { tabletStack: true } }} extraClasses={{ row: { desktopStack: 'my-outer' } }}>
        <ThemeProvider themeOverride={(t) => {
          t.row.extraClasses.desktopStack = `${t.row.extraClasses.desktopStack} my-own`;
          return { ...t, row: Object.assign(t.row.withDefaults({ ...t.row.defaults, tabletStack: false, desktopStack: true }), { extraClasses: t.row.extraClasses }) };
        }}>
          <Row data-row="stacked" />
          <ThemeProvider themeOverride={(t) => {
            t.row.extraClasses.laptopStack = `${t.row.extraClasses.laptopStack} my-last`;
            return t;
          }}><Row data-row="added" /></ThemeProvider>
          <ThemeProvider themeOverride={(t) => { delete t.row.defaults.laptopStack; return t; }}><Row data-row="removed" /></ThemeProvider>
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(warnings).toEqual([]);
    const classes = Object.fromEntries([...html.matchAll(/<div [^>]*>/g)].map(([tag]) =>
      [/data-row="([^"]*)"/.exec(tag)?.[1], (/class="([^"]*)"/.exec(tag)?.[1] ?? '').split(' ').filter(c => /^my-|flex-col$|undefined/.test(c)).join(' ')]));
    expect(classes).toEqual({
      stacked: 'max-desktop:flex-col my-outer my-own',
      added: 'max-desktop:flex-col my-outer my-own my-last',
      removed: '',
    });
  });
});

describe('what useTheme() returns', () => {
  it.each(PAIRS)('holds one value under $old and $new, whoever wrote it', (pair) => {
    const rule = mixes();
    const { path } = pair;
    const written = (slot: Slot, name: string, value: unknown, write: Write = WRITE['in place']) =>
      editing(theme => write(theme, path, slot, { [name]: value }));
    for (const first of namesOf(pair)) for (const second of namesOf(pair)) {
      const defaults = (values: Values) => plain('defaults', path, values);
      const extra = (values: Values) => plain('extraClasses', path, values);
      const cases: [Slot, string, Provided[], unknown][] = [
        ['defaults', 'true', [defaults({ [first]: true })], true],
        ['defaults', 'true, then false', [defaults({ [first]: true }), defaults({ [second]: false })], false],
        ['defaults', 'false, then true', [defaults({ [first]: false }), defaults({ [second]: true })], true],
        ['defaults', `true, then ${pair.other}`, [defaults({ [first]: true }), defaults({ [pair.other]: true })], false],
        ['defaults', `${pair.other}, then true`, [defaults({ [pair.other]: true }), defaults({ [first]: true })], true],
        ['defaults', 'true, then undefined', [defaults({ [first]: true }), defaults({ [second]: undefined })], undefined],
        ['defaults', 'true in theme', [{ theme: at(path, { defaults: { [first]: true } }) }], true],
        ['defaults', 'true in theme, false in themeOverride', [{ theme: at(path, { defaults: { [first]: true } }), themeOverride: written('defaults', second, false) }], false],
        ['defaults', 'true in themeOverride, false in themeDefaults', [{ themeOverride: written('defaults', first, true), ...defaults({ [second]: false }) }], false],
        ...Object.entries(WRITE).flatMap(([way, write]): typeof cases => [
          ['defaults', `true in themeOverride ${way}`, [{ themeOverride: written('defaults', first, true, write) }], true],
          ['defaults', `true, then false in themeOverride ${way}`, [defaults({ [first]: true }), { themeOverride: written('defaults', second, false, write) }], false],
          ['extraClasses', `a class, another in themeOverride ${way}`, [extra({ [first]: 'my-one' }), { themeOverride: written('extraClasses', second, 'my-two', write) }], 'my-two'],
        ]),
        ...Object.entries(REMOVE).flatMap(([way, remove]): typeof cases => [
          ['defaults', `true, then ${way}`, [defaults({ [first]: true }), { themeOverride: editing(theme => remove(theme, path, 'defaults', second)) }], undefined],
          ['extraClasses', `a class, then ${way}`, [extra({ [first]: 'my-one' }), { themeOverride: editing(theme => remove(theme, path, 'extraClasses', second)) }], undefined],
        ]),
        ['extraClasses', 'a class', [extra({ [first]: 'my-one' })], 'my-one'],
        ['extraClasses', 'a class, then another', [extra({ [first]: 'my-one' }), extra({ [second]: 'my-two' })], 'my-two'],
        ['extraClasses', 'a class in theme', [{ theme: at(path, { extraClasses: { [first]: 'my-one' } }) }], 'my-one'],
        ['extraClasses', 'a class in themeOverride, another in extraClasses', [{ themeOverride: written('extraClasses', first, 'my-one'), ...extra({ [second]: 'my-two' }) }], 'my-two'],
        ['extraClasses', 'a class above an unrelated provider', [extra({ [first]: 'my-one' }), { themeDefaults: { button: { main: { lg: true } } } }], 'my-one'],
      ];
      for (const [slot, name, providers, wanted] of cases) {
        const values = nodeAt(themeUnder(...providers), path)[slot];
        const read = namesOf(pair).flatMap(key => [values[key], { ...values }[key]]);
        rule.expect(`${slot} ${first}, ${second}: ${name}`, read.map(String), read.map(() => String(wanted)));
      }
    }
    rule.allHold();
  });
});

describe('a provider made from what useTheme() returns', () => {
  /** A provider inside the others, whose props the app works out from the theme around it. */
  const Derived = ({ from, children }: { from: (theme: ThemeProps) => Provided; children: React.ReactNode }) =>
    <ThemeProvider {...from(useTheme()!)}>{children}</ThemeProvider>;
  const seen = (pair: Pair, around: Provided, from: (theme: ThemeProps) => Provided, props: UntypedProps = {}) =>
    see({ ...pair, draw: given => <Derived from={from}>{pair.draw(given)}</Derived> }, [around], props);

  it.each(PAIRS)('turns $old or $new off, in a copy of the defaults', (pair) => {
    const { path } = pair;
    const copies: Record<string, (theme: ThemeProps, name: string) => Provided> = {
      themeDefaults: (theme, name) => plain('defaults', path, { ...nodeAt(theme, path).defaults, [name]: false }),
      theme: (theme, name) => {
        const node = nodeAt(theme, path);
        return { theme: at(path, node.withDefaults({ ...node.defaults, [name]: false })) };
      },
    };
    const rule = mixes();
    for (const [option, copy] of Object.entries(copies)) for (const outer of namesOf(pair)) for (const name of namesOf(pair)) {
      const { renamed } = pair.shows(seen(pair, plain('defaults', path, { [outer]: true }), theme => copy(theme, name)));
      rule.expect(`${outer}, then ${name}=false in ${option}`, renamed, false);
    }
    rule.allHold();
  });

  it.each(ROW_PAIRS)('adds to the class of $old or $new', (pair) => {
    const rule = mixes();
    for (const outer of namesOf(pair)) for (const name of namesOf(pair)) for (const copied of [false, true]) {
      const { classes } = seen(pair, plain('extraClasses', 'row', { [outer]: 'my-outer' }), (theme) => {
        const { extraClasses } = nodeAt(theme, 'row');
        return plain('extraClasses', 'row', { ...(copied && extraClasses), [name]: `${extraClasses[name] as string} my-own` });
      }, { [pair.old]: true });
      rule.expect(`${outer}, then ${name}${copied ? ' in a copy' : ''}`, classes.filter(c => /^my-|^undefined$/.test(c)).join(' '), 'my-outer my-own');
    }
    rule.allHold();
  });
});

describe('every component, not only Row and Field', () => {
  /** The five props a theme node reads its classes from, all at once: they are five separate choices. */
  const nodes = themeNodes().map(({ path, categories }) => ({
    path, pairs: ROW_PAIRS.filter(pair => categories.includes(pair.category)),
  })).filter(({ pairs }) => pairs.length > 0);
  /** The same edit of every pair on every node that has it. */
  const everywhere = (edit: (path: string, pair: Pair) => void) => { for (const { path, pairs } of nodes) for (const pair of pairs) edit(path, pair); };
  const merged = (slot: Slot, valueOf: (pair: Pair) => Values): Provided => {
    const tree: Values = {};
    for (const { path, pairs } of nodes) {
      const keys = path.split('.');
      const parent = keys.slice(0, -1).reduce<Values>((node, key) => (node[key] ??= {}) as Values, tree);
      parent[lastOf(path)] = Object.assign({}, ...pairs.map(valueOf));
    }
    return { [slot === 'defaults' ? 'themeDefaults' : 'extraClasses']: tree };
  };
  const spellings = (['old', 'new'] as const).flatMap(outer => (['old', 'new'] as const).map(inner => ({ outer, inner })));
  const drawn = (name: string, providers: Provided[], props?: UntypedProps) => {
    const { html, warnings } = draw(under(providers, drawComponent(name, props)));
    return [html, ...warnings].join('\n');
  };
  const drawable = COMPONENTS.filter(name => name !== 'PopupTrigger' && nodes.some(({ path }) => path === themeNodeOf(name)));

  it('walks them all', () => {
    expect(nodes.length).toBeGreaterThanOrEqual(90);
    expect(drawable.length).toBeGreaterThanOrEqual(65);
  });

  it.each(spellings.filter(({ outer, inner }) => outer === inner))('reads the $outer name under both, in an override and from useTheme()', ({ outer }) => {
    const rule = mixes();
    const read = (theme: ThemeProps, where: string) => everywhere((path, pair) => {
      const { defaults, extraClasses } = nodeAt(theme, path);
      const wanted = [true, `my-${pair.old}`];
      for (const name of namesOf(pair)) rule.expect(`${where} ${path} ${name}`, [defaults[name], extraClasses[name]], wanted);
    });
    const around = [merged('defaults', pair => ({ [pair[outer]]: true })), merged('extraClasses', pair => ({ [pair[outer]]: `my-${pair.old}` }))];
    read(themeUnder(...around), 'useTheme()');
    themeUnder(...around, { themeOverride: editing(theme => read(theme, 'an override')) });
    rule.allHold();
  });

  it.each(spellings)('adds to a class: $outer names around, $inner names in the override', ({ outer, inner }) => {
    const props = Object.fromEntries(ROW_PAIRS.map(pair => [pair.old, true]));
    const rule = mixes();
    let changed = 0;
    for (const name of drawable) {
      const wanted = drawn(name, [merged('extraClasses', pair => ({ [pair.old]: `my-${pair.old} my-own` }))], props);
      if (wanted.includes('my-own')) changed += 1;
      const got = drawn(name, [merged('extraClasses', pair => ({ [pair[outer]]: `my-${pair.old}` })), {
        themeOverride: editing(theme => everywhere((path, pair) => {
          const classes = nodeAt(theme, path).extraClasses;
          classes[pair[inner]] = `${classes[pair[inner]] as string} my-own`;
        })),
      }], props);
      rule.expect(name, got === wanted, true);
    }
    rule.allHold();
    expect(changed).toBeGreaterThanOrEqual(60);
  });

  it.each(spellings)('removes a default: $outer names around, $inner names in the override', ({ outer, inner }) => {
    const rule = mixes();
    let changed = 0;
    for (const name of drawable) {
      const on = [merged('defaults', pair => ({ [pair[outer]]: true }))];
      const wanted = drawn(name, [merged('defaults', pair => ({ [pair.old]: true })), merged('defaults', pair => ({ [pair.old]: false }))]);
      if (wanted !== drawn(name, on)) changed += 1;
      for (const way of ['delete', 'withDefaults without it']) {
        const themeOverride = editing(theme => everywhere((path, pair) => REMOVE[way](theme, path, 'defaults', pair[inner])));
        rule.expect(`${name}, ${way}`, drawn(name, [...on, { themeOverride }]) === wanted, true);
      }
    }
    rule.allHold();
    expect(changed).toBeGreaterThanOrEqual(60);
  });
});

describe('what stays as it is', () => {
  const pair = ROW_PAIRS[0];

  it('an override changes the page inside its provider only, and the same way each time it runs', () => {
    const builtIn = JSON.stringify(defaultTheme.row.defaults);
    for (const outer of namesOf(pair)) for (const name of namesOf(pair)) {
      const page = (key: number) => (
        <React.StrictMode>
          <ThemeProvider {...plain('defaults', 'row', { [outer]: true })} {...plain('extraClasses', 'row', { [outer]: 'my-outer' })}>
            <ThemeProvider themeOverride={(theme) => {
              const row = nodeAt(theme, 'row');
              row.extraClasses[name] = `${row.extraClasses[name] as string} my-own`;
              delete row.defaults[name];
              return theme;
            }}><Row data-key={key} {...{ [name]: true }} /><Row /></ThemeProvider>
            <Row />
          </ThemeProvider>
        </React.StrictMode>
      );
      const rows = (root: HTMLElement) => [...root.querySelectorAll('.vane-row')].map(row =>
        row.className.split(/\s+/).filter(c => /^my-|^undefined$|flex-col$/.test(c)).join(' '));
      const wanted = ['max-desktop:flex-col my-outer my-own', '', 'max-desktop:flex-col my-outer'];
      const { container, rerender, unmount } = render(page(1));
      expect(rows(container)).toEqual(wanted);
      rerender(page(2));
      expect(rows(container)).toEqual(wanted);
      unmount();
    }
    // the theme every app starts from, and the page after all of this
    expect(JSON.stringify(defaultTheme.row.defaults)).toBe(builtIn);
    expect(shown(pair, [{}])).toBe('neither');
  });

  it('a theme the app built once, outside its override, is used as it is', () => {
    for (const name of namesOf(pair)) {
      const row = Object.assign(defaultTheme.row.withDefaults(Object.freeze({ ...defaultTheme.row.defaults, [name]: true })), {
        extraClasses: Object.freeze({ [name]: 'my-own' }),
      });
      const built: ThemeProps = { ...defaultTheme, row };
      Object.freeze(row);
      Object.freeze(built);
      const providers: Provided[] = [{ themeOverride: () => built }];
      expect(see(pair, providers).classes).toEqual(expect.arrayContaining(['max-desktop:flex-col', 'my-own']));
      const { defaults, extraClasses } = nodeAt(themeUnder(...providers), 'row');
      for (const read of namesOf(pair)) expect([read, defaults[read], extraClasses[read]]).toEqual([read, true, 'my-own']);
    }
  });

  // an app may keep its theme in an immutable store, or freeze it in development
  it.each<{ edit: string; slot: Slot; values: Values; shows: string }>([
    { edit: 'a default turned on', slot: 'defaults', values: { lg: true }, shows: 'data-size="lg"' },
    { edit: 'a class under the old name', slot: 'extraClasses', values: { [pair.old]: 'my-own' }, shows: 'my-own' },
    { edit: 'a class under the new name', slot: 'extraClasses', values: { [pair.new]: 'my-own' }, shows: 'my-own' },
  ])('an override may freeze the theme it edited and returns: $edit', ({ slot, values, shows }) => {
    const objectsIn = (value: unknown, found = new Set<object>()): Set<object> => {
      if (typeof value !== 'object' || value === null || found.has(value)) return found;
      found.add(value);
      Object.values(value).forEach(child => objectsIn(child, found));
      return found;
    };
    // the theme every other test starts from is never frozen here
    const builtIn = objectsIn(defaultTheme);
    let returned: ThemeProps | undefined;
    const themeOverride = editing((theme) => {
      WRITE['in place'](theme, 'row', slot, values);
      for (const object of objectsIn(theme)) if (!builtIn.has(object)) Object.freeze(object);
      returned = theme;
    });
    expect(see(pair, [], { [pair.old]: true }).html).not.toContain(shows);
    expect(see(pair, [{ themeOverride }], { [pair.old]: true }).html).toContain(shows);
    expect([returned, returned?.row, returned?.row[slot]].map(Object.isFrozen)).toEqual([true, true, true]);
  });

  it.each(ROW_PAIRS)('the built-in classes of $old and $new are read and extended under either name', (r) => {
    // the class mapper's field: `theme.row.themes.size.breakpoint.desktopStack` and so on
    const mapperOf = (theme: ThemeProps) =>
      Object.values((theme.row as unknown as { themes: Record<string, Record<string, Values>> }).themes)
        .flatMap(group => Object.values(group)).find(mapper => mapper && r.old in mapper)!;
    const builtIn = mapperOf(defaultTheme)[r.old] as string;
    for (const first of namesOf(r)) for (const second of namesOf(r)) {
      const add = (name: string, own: string): Provided => ({
        themeOverride: editing((theme) => { mapperOf(theme)[name] = `${mapperOf(theme)[name] as string} ${own}`; }),
      });
      const providers = [add(first, 'my-one'), add(second, 'my-two')];
      expect(namesOf(r).map(name => mapperOf(themeUnder(...providers))[name])).toEqual(namesOf(r).map(() => `${builtIn} my-one my-two`));
      expect(see(r, providers, { [first]: true }).classes.join(' ')).toContain(`${builtIn} my-one my-two`);
    }
  });

  it('a provider that sets no renamed prop adds no name to the theme', () => {
    const renamed = PAIRS.flatMap(namesOf);
    const listed = (theme: ThemeProps) => themeNodes().flatMap(({ path }) => {
      const { defaults, extraClasses } = nodeAt(theme, path);
      return [...Object.keys(defaults), ...Object.keys(extraClasses)].filter(name => renamed.includes(name)).map(name => `${path}.${name}`);
    });
    const lg = { defaults: { lg: true }, extraClasses: { lg: 'my-class' } };
    const providers: Record<string, Provided> = {
      nothing: {},
      theme: { theme: at('row', lg) },
      'themeDefaults and extraClasses': { themeDefaults: { row: lg.defaults }, extraClasses: { row: lg.extraClasses } },
      'themeOverride in place': { themeOverride: editing(theme => Object.assign(theme.row.defaults, lg.defaults)) },
      'themeOverride with a copy': { themeOverride: editing((theme) => { theme.row.defaults = { ...theme.row.defaults, lg: true }; }) },
      'themeOverride with withDefaults': { themeOverride: theme => ({ ...theme, row: theme.row.withDefaults({ ...theme.row.defaults, lg: true }) }) },
    };
    expect(Object.fromEntries(Object.entries(providers).map(([what, provider]) => [what, listed(themeUnder(provider))])))
      .toEqual(Object.fromEntries(Object.keys(providers).map(what => [what, []])));
  });
});
