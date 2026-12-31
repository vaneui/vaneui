/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { gzipSync } from 'zlib';
import postcss, { type AtRule, type Rule } from 'postcss';
import { stripComments, transform } from '../../../scripts/scopePreflightTransform';

// Every byte of the prebuilt sheet has a component behind it. Built here as `npm run build:css:ui` builds it.

const root = path.resolve(__dirname, '../../..');
const componentsDir = path.join(root, 'src/components');
const INDEX = path.join(componentsDir, 'index.css');
const CLI = path.join(root, 'node_modules/@tailwindcss/cli/dist/index.mjs');

let tmp = '';
let built = '';
let run: ReturnType<typeof spawnSync>;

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
  run = spawnSync(process.execPath, [CLI, '-i', path.join(tmp, 'index.css'), '-o', out, '--minify', '--cwd', root], { cwd: root, encoding: 'utf8' });
  built = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
}, 180_000);

afterAll(() => {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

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
        out.push(fs.readFileSync(full, 'utf8'));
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
    const classes = utilityClasses(built);
    expect(classes.length).toBeGreaterThan(100);
    const foreign = classes.filter(name => !source.includes(name)).sort();
    expect({ count: foreign.length, first: foreign.slice(0, 40) }).toEqual({ count: 0, first: [] });
  });

  it('takes a fallback for each of its utility classes in under 3KB more over the network', () => {
    // required here, so the other tests of the sheet run without it
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { addClassFallbacks } = require('../../../scripts/classFallbacks') as { addClassFallbacks(css: string): string };
    const shipped = addClassFallbacks(built);
    const compound = utilityClasses(built).filter(name => !/^(\[|.*\*:|.*(peer|group)-|vane-)/.test(name));
    const named = new Set(utilityClassesOfFallbacks(shipped));
    expect(compound.filter(name => !named.has(name))).toEqual([]);
    expect(gzipSync(shipped).length - gzipSync(built).length).toBeLessThan(3000);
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
