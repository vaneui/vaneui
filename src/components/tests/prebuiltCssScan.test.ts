/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { gzipSync } from 'zlib';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { twMerge } from 'tailwind-merge';
import ts from 'typescript';
import postcss, { type AtRule, type Rule } from 'postcss';
import { stripComments, transform } from '../../../scripts/scopePreflightTransform';
import { Alert, Card, List, Section, Text, ThemeProvider, Title } from '../../index';
import { compoundsOf, matches, type ClassList, type Compound } from './utils/classSelectors';

// Every byte of the prebuilt sheet has a component behind it. Built here as `npm run build:css:ui` builds it.

const root = path.resolve(__dirname, '../../..');
const componentsDir = path.join(root, 'src/components');
const INDEX = path.join(componentsDir, 'index.css');
const CLI = path.join(root, 'node_modules/@tailwindcss/cli/dist/index.mjs');
const TSX = path.join(root, 'node_modules/tsx/dist/cli.mjs');

let tmp = '';
let built = '';
/** The two sheets as the package ships them, after `writeClassFallbacks.ts`. */
const shipped = { ui: '', vars: '' };
let run: ReturnType<typeof spawnSync>;

const node = (...args: string[]) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vane-prebuilt-scan-'));
  const preflight = path.join(tmp, 'generated-scoped-preflight.css');
  fs.writeFileSync(preflight, transform(stripComments(fs.readFileSync(require.resolve('tailwindcss/preflight.css'), 'utf8'))));
  // index.css with its paths made absolute, since it is compiled from a temporary directory
  const input = fs.readFileSync(INDEX, 'utf8').replace(/(["'])((?:\.\.?\/)[^"']+|tailwindcss\/[^"']+)\1/g, (_m, q: string, p: string) => {
    if (/generated-scoped-preflight\.css$/.test(p)) return `${q}${preflight}${q}`;
    if (p.startsWith('tailwindcss/')) return `${q}${require.resolve(p)}${q}`;
    return `${q}${path.resolve(componentsDir, p)}${q}`;
  });
  fs.writeFileSync(path.join(tmp, 'index.css'), input);
  const out = path.join(tmp, 'ui.css');
  run = node(CLI, '-i', path.join(tmp, 'index.css'), '-o', out, '--minify', '--cwd', root);
  built = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';

  const vars = path.join(tmp, 'vars.css');
  node(CLI, '-i', path.join(componentsDir, 'css/vars.css'), '-o', vars, '--minify');
  node(TSX, path.join(root, 'scripts/writeClassFallbacks.ts'), out, vars);
  shipped.ui = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  shipped.vars = fs.existsSync(vars) ? fs.readFileSync(vars, 'utf8') : '';
}, 180_000);

afterAll(() => {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

/** The code without its comments, which Tailwind reads for class names like the rest. */
const withoutComments = (file: string, code: string): string => (file.endsWith('.css') ? stripComments(code) : ts.transpileModule(code, {
  fileName: file, compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
}).outputText);

/** The library's own source: src/**, but not its tests, its test setup or the files they keep. */
function librarySource(): string {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (['tests', '__tests__', '__mocks__', '__snapshots__'].includes(entry.name)) continue;
        walk(full);
      } else if (/\.(tsx?|css)$/.test(entry.name) && !/\.test\.|\.spec\.|setupTests|generated-scoped-preflight/.test(entry.name)) {
        out.push(withoutComments(entry.name, fs.readFileSync(full, 'utf8')));
      }
    }
  };
  walk(path.join(root, 'src'));
  return out.join('\n');
}

/** The class names of a selector, unescaped (`.max-tablet\:px-4` is `max-tablet:px-4`). */
function classNames(selector: string): string[] {
  return [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map(m => m[1].replace(/\\(.)/g, '$1'));
}

/** Every theme class the sheet holds a `vane-fallback:` name for. */
const utilityClassesOfFallbacks = (css: string): string[] =>
  [...css.matchAll(/:where\(\.vane-fallback\\:((?:\\.|[\w-])+)\)/g)].map(m => m[1].replace(/\\(.)/g, '$1'));

/** Every class a rule of the utilities layer is written for. */
function utilityClasses(css: string): string[] {
  const names = new Set<string>();
  postcss.parse(css).walkRules((rule: Rule) => {
    let inUtilities = false;
    for (let p = rule.parent; p && p.type !== 'root'; p = p.parent as typeof p) {
      if (p.type === 'atrule' && (p as AtRule).name === 'layer' && (p as AtRule).params === 'utilities') inUtilities = true;
    }
    if (!inUtilities) return;
    // a utility's own class is the first class of its selector; later ones are context (`group`, a variant's parent)
    for (const item of rule.selectors) {
      const first = classNames(item)[0];
      if (first) names.add(first);
    }
  });
  return [...names];
}

const toMs = (v: string) => (/ms$/.test(v.trim()) ? parseFloat(v) : /s$/.test(v.trim()) ? parseFloat(v) * 1000 : NaN);
const bezier = (v: string) => v.match(/cubic-bezier\(([^)]+)\)/)?.[1].split(',').map(x => Number(x.trim()));
/** The value the last root-level declaration of a custom property gives it in a stylesheet. */
function declaredValue(css: string, name: string): string | undefined {
  let value: string | undefined;
  postcss.parse(css).walkDecls(name, d => { value = d.value.trim(); });
  return value;
}

describe('the prebuilt stylesheet', () => {
  it('builds', () => {
    expect({ status: run.status, stderr: String(run.stderr ?? '').split('\n').filter(l => /error/i.test(l)).slice(0, 5) }).toEqual({ status: 0, stderr: [] });
    expect(built.length).toBeGreaterThan(10_000);
  });

  it('holds no utility class that only a test, a fixture, the playground or a doc names: the build scans the library source alone', () => {
    const source = librarySource();
    // whole names: `p-2` is not in `gap-2`
    const isNamed = (name: string) => new RegExp(`(?<![\\w:-])${name.replace(/[^\w-]/g, '\\$&')}(?![\\w-])`).test(source);
    const classes = utilityClasses(built);
    expect(classes.length).toBeGreaterThan(100);
    const foreign = classes.filter(name => !isNamed(name)).sort();
    expect({ count: foreign.length, first: foreign.slice(0, 40) }).toEqual({ count: 0, first: [] });
  });

  it('takes a fallback for each of its utility classes in under 4KB more over the network', () => {
    const compound = utilityClasses(built).filter(name => !/^(\[|.*\*:|.*(peer|group)-|vane-)/.test(name));
    const named = new Set(utilityClassesOfFallbacks(shipped.ui));
    expect(compound.filter(name => !named.has(name))).toEqual([]);
    expect(gzipSync(shipped.ui).length - gzipSync(built).length).toBeLessThan(4000);
  });

  it('runs a bare `transition` on the components\' duration and curve, not Tailwind\'s 150ms default', () => {
    const tokens = fs.readFileSync(path.join(componentsDir, 'css/tokens.css'), 'utf8');
    const components = {
      duration: tokens.match(/^\s*--transition-duration:\s*([^;]+);/m)?.[1].trim() ?? '',
      timing: tokens.match(/^\s*--transition-timing:\s*([^;]+);/m)?.[1].trim() ?? '',
    };
    const reads = (value: string | undefined, token: string) => value === undefined || new RegExp(`^var\\(${token}\\b`).test(value);
    const duration = declaredValue(built, '--default-transition-duration');
    const timing = declaredValue(built, '--default-transition-timing-function');
    expect({
      duration: reads(duration, '--transition-duration') || toMs(duration!) === toMs(components.duration),
      timing: reads(timing, '--transition-timing') || JSON.stringify(bezier(timing!)) === JSON.stringify(bezier(components.timing)),
    }).toEqual({ duration: true, timing: true });
    expect({ duration, timing, components }).toEqual(expect.objectContaining({ components }));
  });
});

const FALLBACK = 'vane-fallback:';
const SURFACE = 'bg-(--bg-color)';

/** An element with these classes. What else the component puts on it stays open. */
const withClasses = (...classes: readonly string[]): ClassList => ({
  classes: ['vane-part', ...classes], isKnown: cls => !cls.startsWith('vane-') || cls.startsWith(FALLBACK),
});

/** A class of the app for the same thing, without a rule: `max-tablet:px-zz` for `max-tablet:px-(--px-tablet)`. */
const withoutARule = (cls: string) => cls.replace(/^((?:[\w-]+:)*)([a-z]+-?).*$/, '$1$2zz');

/** Each class of the sheet that has a fallback, with the first rule for a component that `isWrong` finds. */
function wrongRules(compounds: readonly Compound[], isWrong: (parts: Compound['parts'], cls: string, compound: Compound) => boolean): Record<string, string> {
  const found: Record<string, string> = {};
  for (const cls of new Set(utilityClassesOfFallbacks(shipped.ui))) {
    const wrong = compounds.filter(compound => isWrong(compound.parts, cls, compound));
    if (wrong.length > 0) found[cls] = `${wrong.length} rules, as ${wrong[0].selector}`;
  }
  return found;
}

describe('a rule for a component that asks for a utility class', () => {
  /** Held in class-fallback.spec.ts instead. */
  const LEFT_OUT: Record<string, { rules: RegExp; reason: string }> = {
    'cursor-pointer': { rules: /./, reason: 'the app\'s own cursor wins on a disabled control, so the selector of its rule cannot match the fallback' },
    'w-fit': { rules: /"data-own-width"/, reason: 'a width class of the app is a width of the popup\'s own, which its content wraps to' },
  };

  it('is there to be read', () => {
    expect(utilityClassesOfFallbacks(shipped.ui).length).toBeGreaterThan(300);
    for (const css of Object.values(shipped)) expect(compoundsOf(css).length).toBeGreaterThan(50);
  });

  it('matches in the prebuilt sheet when a class without a rule took it out', () => {
    expect(wrongRules(compoundsOf(shipped.ui), (parts, cls, { key }) => !LEFT_OUT[cls]?.rules.test(key)
      && matches(parts, withClasses(withoutARule(cls), FALLBACK + cls)) !== matches(parts, withClasses(cls)))).toEqual({});
  });

  it('does not match in the prebuilt sheet when a class that has a rule there took it out', () => {
    const own = utilityClasses(built).filter(cls => !cls.includes('(--'));
    const winners = (cls: string) => own.filter(other => other !== cls && twMerge(`${cls} ${other}`) === other);
    expect(wrongRules(compoundsOf(shipped.ui), (parts, cls, { key }) => key.includes(`"name":"${cls}"`) && winners(cls).some(winner =>
      matches(parts, withClasses(winner, FALLBACK + cls)) !== matches(parts, withClasses(winner))))).toEqual({});
  });

  it('does not match a fallback in an app\'s own Tailwind build, but to tell a surface', () => {
    // the class for the whole width stays when one for a narrower screen is taken out, or is taken out with it
    expect(wrongRules(compoundsOf(shipped.vars), (parts, cls) => cls !== SURFACE && !cls.startsWith('max-')
      && matches(parts, withClasses(withoutARule(cls), FALLBACK + cls)) !== matches(parts, withClasses(withoutARule(cls))))).toEqual({});
  });
});

describe('a background class of the app', () => {
  // the e2e Tailwind build scans this file, so the names are put together at run time
  const background = (...values: string[]) => values.map(value => ['bg', value].join('-')).join(' ');
  const SEE_THROUGH = [
    background('white/10'), background('black/20'), background('primary/[0.08]'), background('white/[10%]'), background('white/(--o)'),
    background('[#fff]/10'), background('(--brand)/50'), background('inherit'), background('transparent'), background('white', 'white/10'),
  ];
  const OPAQUE = [background('white'), background('white/100'), background('[#fff]'), background('(--brand)'), background('white/10', 'white')];

  const PAINTED: Record<string, (className?: string) => React.ReactElement> = {
    Section: className => React.createElement(Section, { primary: true, className }),
    Card: className => React.createElement(Card, { className }),
    'Card filled': className => React.createElement(Card, { filled: true, className }),
    Alert: className => React.createElement(Alert, { className }),
    'Text filled': className => React.createElement(Text, { filled: true, className }),
    'Title filled': className => React.createElement(Title, { filled: true, className }),
    'List filled': className => React.createElement(List, { filled: true, transparent: false, className }),
    'Section by a provider': className => React.createElement(
      ThemeProvider, { extraClasses: { section: { primary: className ?? '' } }, children: React.createElement(Section, { primary: true }) },
    ),
  };
  const classesOf = (element: React.ReactElement): string[] =>
    renderToStaticMarkup(element).match(/class="([^"]*)"/)![1].replace(/&amp;/g, '&').replace(/&#x27;/g, '\'').split(' ');

  /** Where a sheet tells the component with each class from the same one with the classes `expected` gives. */
  function told(css: string, given: readonly string[], expected: (classes: string[], bare: string[]) => string[], asks: (key: string) => boolean = () => true) {
    const compounds = compoundsOf(css).filter(({ key }) => asks(key));
    const answer = (parts: Compound['parts'], classes: readonly string[]) => matches(parts, { classes, isKnown: () => true });
    return Object.entries(PAINTED).flatMap(([name, draw]) => given.flatMap((className) => {
      const [classes, bare] = [classesOf(draw(className)), classesOf(draw())];
      const wanted = expected(classes, bare);
      const wrong = compounds.filter(({ parts }) => answer(parts, classes) !== answer(parts, wanted));
      return wrong.length > 0 ? [`${name} ${className}: ${wrong.length} rules`] : [];
    }));
  }
  const asksForASurface = (key: string) => key.includes(`"name":"${SURFACE}"`);

  it('that shows what is under it leaves every rule of an own build as without the fallbacks', () => {
    // a class the merge adds to mark one is a `vane-` class too
    const withoutFallbacks = (classes: string[], bare: string[]) => classes.filter(cls => !cls.startsWith('vane-') || bare.includes(cls));
    expect(told(shipped.vars, SEE_THROUGH, withoutFallbacks)).toEqual([]);
  });

  it('that covers it keeps the component a surface in an own build', () => {
    expect(told(shipped.vars, OPAQUE, (_classes, bare) => bare, asksForASurface)).toEqual([]);
  });

  it('without a rule in the prebuilt sheet keeps it one there, see-through or not', () => {
    const ruled = new Set(utilityClasses(built));
    const ruleless = [...SEE_THROUGH, ...OPAQUE].filter(className => !className.split(' ').some(cls => ruled.has(cls)));
    expect(ruleless).toHaveLength(SEE_THROUGH.length + OPAQUE.length - 1);
    expect(told(shipped.ui, ruleless, (_classes, bare) => bare, asksForASurface)).toEqual([]);
  });
});
