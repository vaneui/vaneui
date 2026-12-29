/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as path from 'path';
import postcss, { type ChildNode, type Container, type Rule } from 'postcss';
import { ComponentKeys, DeprecatedKeys, PropDescriptions } from '../ui/props';
import { ComponentTheme } from '../ui/theme/common/ComponentTheme';
import { defaultTheme } from '../defaultTheme';

// The descriptions of the prop categories and of their props are the text of the docs' props tables
// and of the editor's hover card, so a reader takes a CSS property they name at its word: "disables
// pointer events" tells a reader that a Tooltip around a disabled Button cannot open, and "removes
// max-height" that a max-height of their own stops applying. Each claim here is read from what the
// category's class mappers emit, on every theme node of the default theme that takes the category:
// the classes a key adds (the classes with it, less the classes with its category left out), and the
// CSS those classes set, compiled with Tailwind (utilities) or read from rules.css and tokens.css
// (the library's own marker classes). A description that names a property no class of its category
// sets is wrong for every component that takes it.
//
// What counts as naming a property: a CSS property's own name (`align-self`, `min-width: 0`,
// `field-sizing: content`), or its name in words (`pointer events`, `line height`) where the words
// are the whole name of a property the classes could set. A key whose classes the test cannot read
// (a class neither Tailwind nor the library's stylesheets know) is left out, and listed.

const root = path.resolve(__dirname, '../../..');
const cssDir = path.join(root, 'src/components/css');
const RULES_CSS = fs.readFileSync(path.join(cssDir, 'rules.css'), 'utf8');
const TOKENS_CSS = fs.readFileSync(path.join(cssDir, 'tokens.css'), 'utf8');

// Tailwind's compiler, as a consumer's build runs it (read through Jest: ts-jest resolves packages
// the way Node's CommonJS does, which does not see the package's types)
interface Stylesheet { path: string; base: string; content: string }
interface CompileOptions { base: string; loadStylesheet(id: string, base: string): Promise<Stylesheet> }
interface TailwindApi {
  compile(css: string, options: CompileOptions): Promise<{ build(candidates: string[]): string }>;
  __unstable__loadDesignSystem(css: string, options: CompileOptions): Promise<{ getClassList(): Array<[string, unknown]> }>;
}
const { compile, __unstable__loadDesignSystem } = jest.requireActual<TailwindApi>('tailwindcss');

type Keys = Record<string, string>;
interface ThemeInternals {
  categories: readonly string[];
  resolveExtractedKeys(props: Record<string, boolean>): Keys;
}

/** Every ComponentTheme node of the default theme, with its path (`button.main`). */
function themeNodes(): Array<{ at: string; theme: ComponentTheme<never, object> }> {
  const out: Array<{ at: string; theme: ComponentTheme<never, object> }> = [];
  const seen = new WeakSet<object>();
  const walk = (node: unknown, at: string[]) => {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (node instanceof ComponentTheme) {
      out.push({ at: at.join('.'), theme: node as ComponentTheme<never, object> });
      return;
    }
    for (const [key, child] of Object.entries(node)) walk(child, [...at, key]);
  };
  walk(defaultTheme, []);
  return out;
}

const DEPRECATED = new Set(Object.keys(DeprecatedKeys));

/** The classes each key adds, per category, on every theme node that takes the category. */
function classesByKey(): Map<string, Map<string, Set<string>>> {
  const byCategory = new Map<string, Map<string, Set<string>>>();
  for (const { theme } of themeNodes()) {
    const internals = theme as unknown as ThemeInternals;
    for (const category of internals.categories) {
      const keys = (ComponentKeys as Record<string, readonly string[]>)[category] ?? [];
      for (const key of keys) {
        if (DEPRECATED.has(key)) continue;
        const on = internals.resolveExtractedKeys.call(theme, { [key]: true });
        const off: Keys = { ...on };
        delete off[category];
        const without = new Set(theme.getClasses({} as never, off).flatMap(c => c.split(/\s+/)));
        const added = theme.getClasses({} as never, on).flatMap(c => c.split(/\s+/)).filter(c => c && !without.has(c));
        const forCategory = byCategory.get(category) ?? new Map<string, Set<string>>();
        const set = forCategory.get(key) ?? new Set<string>();
        for (const c of added) set.add(c);
        forCategory.set(key, set);
        byCategory.set(category, forCategory);
      }
    }
  }
  return byCategory;
}

/** A declaration a class sets: on the element itself, or on something inside it (`[&_svg]:...`, `::before`). */
interface Decl { prop: string; value: string; self: boolean }

/** `&:hover`, `&:focus-visible`, `&[aria-current]`: the element itself in a state. */
const SELF_SELECTOR = /^&(?::(?!:)[\w-]+(?:\([^)]*\))?|\[[^\]]+\])*$/;

function declarationsOf(rule: Rule): Decl[] {
  const out: Decl[] = [];
  const walk = (node: Container, self: boolean) => {
    for (const child of node.nodes ?? []) {
      if (child.type === 'decl') out.push({ prop: child.prop, value: child.value, self });
      else if (child.type === 'rule') walk(child, self && SELF_SELECTOR.test(child.selector.trim()));
      else if (child.type === 'atrule') walk(child, self);
    }
  };
  walk(rule, true);
  return out;
}

const unescape = (s: string) => s.replace(/\\([0-9a-fA-F]{1,6}) ?/g, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

/** The class names of a compound or complex selector, unescaped. */
const classNames = (selector: string) => [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map(m => unescape(m[1]));

async function loadStylesheet(id: string, base: string): Promise<Stylesheet> {
  const file = id.startsWith('.') || path.isAbsolute(id) ? path.resolve(base, id) : require.resolve(id, { paths: [base] });
  return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
}

let byKey: Map<string, Map<string, Set<string>>>;
/** What each class sets (no entry: no stylesheet knows the class). */
const css = new Map<string, Decl[]>();
/** The custom properties each custom property's declarations read (`--vane-grid-fit` reads `--grid-min`). */
const reads = new Map<string, Set<string>>();
/** Every CSS property name Tailwind's utilities or the library's stylesheets set. */
const vocabulary = new Set<string>();

beforeAll(async () => {
  byKey = classesByKey();
  const emitted = new Set<string>();
  for (const keys of byKey.values()) for (const classes of keys.values()) for (const c of classes) emitted.add(c);

  // the utilities, compiled as a consumer's Tailwind build compiles them (with the library's tokens,
  // which register the breakpoints and the theme variables the classes read)
  const input = `@import "tailwindcss/theme.css"; @import "./tokens.css"; @import "tailwindcss/utilities.css";`;
  const compiler = await compile(input, { base: cssDir, loadStylesheet });
  const add = (cls: string, decls: Decl[]) => css.set(cls, [...(css.get(cls) ?? []), ...decls]);
  postcss.parse(compiler.build([...emitted])).walkRules(rule => {
    if (rule.parent?.type === 'rule') return;
    const names = classNames(rule.selector);
    if (names.length !== 1 || !/^\.((?:\\.|[\w-])+)$/.test(rule.selector.trim())) return;
    add(names[0], declarationsOf(rule));
  });

  // the library's own classes, from rules.css and tokens.css: a class in the last compound of a
  // selector is the element the rule styles; anywhere before it, an ancestor of what it styles
  for (const sheet of [RULES_CSS, TOKENS_CSS]) {
    postcss.parse(sheet).walkRules(rule => {
      const decls = (rule.nodes as ChildNode[]).filter(n => n.type === 'decl').map(n => n as unknown as { prop: string; value: string });
      if (!decls.length) return;
      for (const selector of rule.selectors) {
        const compounds = selector.split(/\s*[\s>+~]\s*(?![^(]*\))/).filter(Boolean);
        const last = compounds[compounds.length - 1] ?? '';
        const lastClasses = new Set(classNames(last.replace(/::?[\w-]+(\([^)]*\))?$/, m => (m.startsWith('::') ? '' : m))));
        const pseudoElement = /::/.test(last);
        for (const cls of classNames(selector)) {
          if (!emitted.has(cls)) continue;
          add(cls, decls.map(d => ({ prop: d.prop, value: d.value, self: lastClasses.has(cls) && !pseudoElement })));
        }
      }
    });
  }

  // what each custom property reads, wherever the library declares it
  for (const sheet of [RULES_CSS, TOKENS_CSS]) {
    postcss.parse(sheet).walkDecls(d => {
      if (!d.prop.startsWith('--')) return;
      const set = reads.get(d.prop) ?? new Set<string>();
      for (const [, name] of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) set.add(name);
      reads.set(d.prop, set);
    });
  }

  // the vocabulary: every property any Tailwind utility sets, and every one the stylesheets set
  const system = await __unstable__loadDesignSystem(`@import "tailwindcss/theme.css";`, { base: cssDir, loadStylesheet });
  const everything = await compile(`@import "tailwindcss/theme.css"; @import "tailwindcss/utilities.css";`, { base: cssDir, loadStylesheet });
  for (const sheet of [everything.build(system.getClassList().map(([name]) => name)), RULES_CSS, TOKENS_CSS]) {
    postcss.parse(sheet).walkDecls(d => { if (!d.prop.startsWith('--')) vocabulary.add(d.prop); });
  }
}, 60_000);

/** The properties `prop` stands for or is part of: a shorthand covers its longhands, and the other way round. */
const covers = (named: string, set: string) => set === named || set.startsWith(`${named}-`) || named.startsWith(`${set}-`);

/** Words that begin a property's name and read as a verb in a sentence ("align items to the start"). */
const VERB_FIRST = new Set(['align', 'justify', 'place', 'break']);

/**
 * The CSS properties a text names for its own element: their own names, a single-word one only in a
 * declaration (`(min-width: 0)`, `` `flex: 1 1 0%` ``), and hyphenated ones in words ("pointer
 * events"). A property of another element ("the parent's align-items", "independent of the parent's
 * align-items") is not named for this one.
 */
function namedProperties(text: string): string[] {
  const lower = text.toLowerCase()
    .replace(/\bindependent of [^.;]+/g, ' ')
    .replace(/\b(?:parent|ancestor|container)'s\s+[\w-]+(?:\s+value)?/g, ' ');
  const found = new Set<string>();
  for (const prop of vocabulary) {
    const own = prop.includes('-')
      ? new RegExp(`(?<![\\w-])${prop}(?![\\w-])`)
      : new RegExp(`(?<=[(\`]\\s*|i\\.e\\.\\s*)${prop}\\s*:\\s*[\\w#.(%-]`);
    const parts = prop.split('-');
    const words = prop.includes('-') && !prop.startsWith('-') && !VERB_FIRST.has(parts[0])
      ? new RegExp(`(?<![\\w-])${parts.join('\\s+')}(?![\\w-])`) : null;
    if (own.test(lower) || (words && words.test(lower))) found.add(prop);
  }
  // a longer name wins over the shorter one inside it (`list-style-position`, not `list-style`)
  return [...found].filter(p => ![...found].some(q => q !== p && q.includes(p) && new RegExp(`(?<![\\w-])${q.split('-').join('[\\s-]+')}`).test(lower)));
}

/** The declarations a set of classes makes, and the classes no stylesheet knows. */
function setBy(classes: Iterable<string>): { decls: Decl[]; unknown: string[] } {
  const decls: Decl[] = [];
  const unknown: string[] = [];
  for (const cls of classes) {
    const known = css.get(cls);
    if (known === undefined) unknown.push(cls);
    else decls.push(...known);
  }
  return { decls, unknown };
}

describe('Prop descriptions: the CSS properties they name are the ones their classes set', () => {
  it('reads the classes of every category from the theme, and the CSS of nearly all of them', () => {
    const all = [...byKey.values()].flatMap(keys => [...keys.values()].flatMap(set => [...set]));
    const unknown = [...new Set(all.filter(c => !css.has(c)))];
    // a class no stylesheet knows sets nothing: the check below cannot read it, so keep them few
    expect({ classes: new Set(all).size > 200, unknown: unknown.length <= 25 ? true : unknown }).toEqual({ classes: true, unknown: true });
    expect(vocabulary.has('pointer-events') && vocabulary.has('field-sizing') && vocabulary.has('align-self')).toBe(true);
  });

  it('reads the properties the descriptions name: the sweep below is not empty', () => {
    const named = (category: string, prop: string) => namedProperties(PropDescriptions[category].props[prop].description);
    expect({
      alignSelfStart: named('alignSelf', 'alignSelfStart'),
      minW0: named('minW', 'minW0'),
      autosize: named('autosize', 'autosize'),
      squircle: named('shape', 'squircle'),
      textBalance: named('textWrap', 'textBalance'),
      breakAll: named('wordBreak', 'breakAll'),
      flex1: named('flex', 'flex1').includes('flex'),
      pointerEvents: namedProperties('A sentence that turns pointer events off.'),
      parents: namedProperties("Use the parent's align-items value (align-self: auto)"),
    }).toEqual({
      alignSelfStart: ['align-self'],
      minW0: ['min-width'],
      autosize: ['field-sizing'],
      squircle: ['corner-shape'],
      textBalance: ['text-wrap'],
      breakAll: ['word-break'],
      flex1: true,
      pointerEvents: ['pointer-events'],
      parents: ['align-self'],
    });
  });

  it('the disabled category does not say it turns pointer events off: a disabled component keeps them, so a Tooltip around it opens', () => {
    const classes = [...(byKey.get('disabled')?.get('disabled') ?? [])];
    const offOnSelf = setBy(classes).decls.filter(d => d.prop === 'pointer-events' && d.value === 'none' && d.self);
    // what the classes do: no class of the disabled category turns pointer events off on the element
    expect({ classes, offOnSelf }).toEqual({ classes, offOnSelf: [] });
    // and what the description says of it
    const texts = { category: PropDescriptions.disabled.description, prop: PropDescriptions.disabled.props.disabled.description };
    const saysOff = Object.entries(texts).filter(([, text]) =>
      /\b(disables?|turns? off|removes?|blocks?|no|without|none)\b[^.;:]*\bpointer[\s-]+events\b|\bpointer[\s-]+events\b[^.;:]*\b(none|off|disabled)\b/i.test(text));
    expect(saysOff).toEqual([]);
  });

  it('a category\'s description names only CSS properties its classes set', () => {
    const problems: string[] = [];
    for (const [category, entry] of Object.entries(PropDescriptions)) {
      const keys = byKey.get(category);
      if (!keys) continue;
      const classes = [...keys.values()].flatMap(set => [...set]);
      // a category that adds no class works through the element's attributes: nothing to read here
      if (!classes.length) continue;
      const { decls, unknown } = setBy(classes);
      if (unknown.length) continue;
      for (const named of namedProperties(entry.description)) {
        if (!decls.some(d => covers(named, d.prop))) problems.push(`${category}: names ${named}, its classes set ${[...new Set(decls.map(d => d.prop))].sort().join(', ') || 'nothing'}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('a prop\'s description names only CSS properties its classes set', () => {
    const problems: string[] = [];
    for (const [category, entry] of Object.entries(PropDescriptions)) {
      const keys = byKey.get(category);
      if (!keys) continue;
      for (const [prop, { description }] of Object.entries(entry.props)) {
        const classes = keys.get(prop);
        if (!classes || !classes.size) continue;
        const { decls, unknown } = setBy(classes);
        if (unknown.length) continue;
        for (const named of namedProperties(description)) {
          if (!decls.some(d => covers(named, d.prop))) problems.push(`${category}.${prop}: names ${named}, its classes set ${[...new Set(decls.map(d => d.prop))].sort().join(', ') || 'nothing'}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('a prop\'s description names only the classes it emits ("emits font-sans", "= `shrink-0`")', () => {
    const problems: string[] = [];
    for (const [category, entry] of Object.entries(PropDescriptions)) {
      const keys = byKey.get(category);
      if (!keys) continue;
      for (const [prop, { description }] of Object.entries(entry.props)) {
        const classes = keys.get(prop);
        if (!classes || !classes.size) continue;
        const named = [
          ...[...description.matchAll(/\bemits\s+`?([\w[\]():.-]+?)`?(?=[\s),;]|$)/g)].map(m => m[1]),
          ...[...description.matchAll(/\(=\s*`([^`]+)`/g)].map(m => m[1]),
        ];
        for (const cls of named) {
          // the class itself, or the same utility under a variant (`max-tablet:font-sans`)
          if (![...classes].some(c => c === cls || c.endsWith(`:${cls}`))) problems.push(`${category}.${prop}: says it emits ${cls}, emits ${[...classes].join(' ')}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('names the custom properties its classes read or set ("uses --max-height", "set --sticky-top")', () => {
    const problems: string[] = [];
    for (const [category, entry] of Object.entries(PropDescriptions)) {
      const keys = byKey.get(category);
      if (!keys) continue;
      const texts: Array<[string, string, Set<string>]> = [
        [category, entry.description, new Set([...keys.values()].flatMap(set => [...set]))],
        ...Object.entries(entry.props).map(([prop, d]) => [`${category}.${prop}`, d.description, keys.get(prop) ?? new Set<string>()] as [string, string, Set<string>]),
      ];
      for (const [where, text, classes] of texts) {
        if (!classes.size) continue;
        const { decls, unknown } = setBy(classes);
        if (unknown.length) continue;
        // the custom properties the classes set or read, and those they read in turn
        const touchedVars = new Set<string>();
        const visit = (name: string) => {
          if (touchedVars.has(name)) return;
          touchedVars.add(name);
          for (const next of reads.get(name) ?? []) visit(next);
        };
        for (const d of decls) {
          if (d.prop.startsWith('--')) visit(d.prop);
          for (const [, name] of d.value.matchAll(/(--[\w-]+)/g)) visit(name);
        }
        for (const [, name] of text.matchAll(/(--[a-z][\w-]*)/g)) {
          const touched = touchedVars.has(name);
          if (!touched) problems.push(`${where}: names ${name}, its classes neither set nor read it`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
