/**
 * @jest-environment node
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';

// `@vaneui/ui/tokens.json`: the tokens of tokens.css in the Design Tokens Community Group format
// (2025.10), for tools that read tokens rather than CSS (design tools, native apps, a docs page). The
// build generates it from tokens.css (`scripts/generateDesignTokens.ts <out>`, run by `npm run build`
// into dist/tokens.json), so it never drifts from the stylesheet.
//
// What a reader of the file needs: it parses; every token has a type and a value valid for it;
// aliases resolve; every color of the light and the dark scheme is there with the value the
// stylesheet gives it (scheme colors in a `light` and a `dark` group); the role colors are aliases of
// the colors they name; and the package ships it at `@vaneui/ui/tokens.json`.
//
// Paths the file is read at (the CSS name without its group prefix):
//   --color-<name>      light.color.<name> and dark.color.<name>
//   --shadow-<name>     light.shadow.<name> and dark.shadow.<name> (the alphas differ per scheme)
//   --transition-<name> transition.<name>
//   --breakpoint-<name> breakpoint.<name>

const root = path.resolve(__dirname, '../../..');
const tokensCss = fs.readFileSync(path.join(root, 'src/components/css/tokens.css'), 'utf-8').replace(/\r\n/g, '\n');
const paletteCss = fs.readFileSync(require.resolve('tailwindcss/theme.css'), 'utf-8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'));
const GENERATOR = path.join(root, 'scripts/generateDesignTokens.ts');

// ── tokens.css, read the way schemeTokens.test.ts reads it ────────────────────────────────────
function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()]));
}
const themeEnd = tokensCss.indexOf('\n}\n');
const themeTokens = declarations(tokensCss.slice(tokensCss.indexOf('@theme {'), themeEnd));
const rules = [...tokensCss.slice(themeEnd + 2).matchAll(/^([^\s/*{}][^{}]*?)\s*\{([^{}]*)\n\}/gm)]
  .map(m => ({ selectors: m[1].split(',').map(s => s.trim()), body: m[2] }));
const DARK = [':root[data-theme="dark"]', '[data-theme="dark"]', ':host([data-theme="dark"])'];
const LIGHT = ['[data-theme="light"]:not(:root)', ':host([data-theme="light"])'];
const rule = (selectors: string[]) =>
  rules.find(r => r.selectors.filter(s => !/data-theme="system"/.test(s)).join() === selectors.join());
const pairs = declarations(rule([...DARK, ...LIGHT])?.body ?? '');
const darkOnly = declarations(rule(DARK)?.body ?? '');
const palette = declarations(paletteCss);

type Scheme = 'light' | 'dark';
const SCHEMES: Scheme[] = ['light', 'dark'];

/** A token's CSS value in one scheme, with var() references followed (to the palette at the end). */
function cssValue(name: string, scheme: Scheme, seen = new Set<string>()): string {
  if (seen.has(name)) throw new Error(`cycle at --${name}`);
  seen.add(name);
  let value: string | undefined;
  if (scheme === 'dark' && darkOnly.has(name)) value = darkOnly.get(name);
  else if (scheme === 'dark' && pairs.has(name)) {
    // a pair gives its dark side; a plain value there (a role token redeclared as var()) is both sides
    const pair = pairs.get(name)!;
    value = /^light-dark\(/.test(pair) ? pair.match(/^light-dark\((.+), (.+)\)$/)?.[2] : pair;
  } else value = themeTokens.get(name) ?? palette.get(name);
  if (value === undefined || value === 'initial') throw new Error(`no value for --${name} in the ${scheme} scheme`);
  return followVar(value, scheme, seen);
}

/** `var(--x)` and `var(--x, fallback)`: the value of --x in the scheme, else the fallback. */
function followVar(value: string, scheme: Scheme, seen: Set<string>): string {
  const ref = value.match(/^var\(--([a-z0-9-]+)\s*(?:,\s*(.+))?\)$/);
  if (!ref) return value;
  try {
    return cssValue(ref[1], scheme, new Set(seen));
  } catch (e) {
    if (ref[2] === undefined) throw e;
    return followVar(ref[2].trim(), scheme, seen);
  }
}

// ── colors: CSS strings and DTCG values compared in OKLCH ─────────────────────────────────────
interface Oklch { l: number; c: number; h: number | null; alpha: number }

function hexToOklch(hex: string): Oklch {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(A, B);
  return { l: L, c: C, h: C < 1e-4 ? null : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360, alpha: 1 };
}

function cssColor(value: string): Oklch {
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)) return hexToOklch(value);
  const m = value.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (!m) throw new Error(`unsupported CSS color: ${value}`);
  const l = Number(m[1]) / (m[2] ? 100 : 1);
  const c = Number(m[3]);
  const alpha = m[5] === undefined ? 1 : Number(m[5]) / (m[6] ? 100 : 1);
  return { l, c, h: m[4] === 'none' || c < 1e-4 ? null : Number(m[4]), alpha };
}

function sameColor(a: Oklch, b: Oklch): boolean {
  if (Math.abs(a.l - b.l) > 0.002 || Math.abs(a.c - b.c) > 0.002 || Math.abs(a.alpha - b.alpha) > 0.005) return false;
  if (a.c < 0.02 || b.c < 0.02 || a.h === null || b.h === null) return true;
  const dh = Math.abs(a.h - b.h) % 360;
  return Math.min(dh, 360 - dh) <= 1;
}

// ── the DTCG file ─────────────────────────────────────────────────────────────────────────────
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Group = { [key: string]: Json };
interface Token { path: string[]; type: string | undefined; value: Json }

const isObject = (v: Json | undefined): v is Group => typeof v === 'object' && v !== null && !Array.isArray(v);
const ALIAS = /^\{([^{}]+)\}$/;

/** Every token of the file (an object with `$value`), with the `$type` it has or inherits from its groups. */
function tokensOf(group: Group, at: string[] = [], inherited?: string): Token[] {
  const type = typeof group.$type === 'string' ? group.$type : inherited;
  if ('$value' in group) return [{ path: at, type, value: group.$value }];
  return Object.entries(group).filter(([key]) => !key.startsWith('$')).flatMap(([key, child]) =>
    isObject(child) ? tokensOf(child, [...at, key], type) : []);
}

function tokenAt(file: Group, dotted: string | string[]): Token | undefined {
  const parts = Array.isArray(dotted) ? dotted : dotted.split('.');
  return tokensOf(file).find(t => t.path.join('.') === parts.join('.'));
}

/** Follows a `{group.token}` alias (or a chain of them) to the token that holds a value. */
function resolveAlias(file: Group, value: Json, seen: string[] = []): { value: Json; type?: string } {
  const ref = typeof value === 'string' ? value.match(ALIAS) : null;
  if (!ref) return { value };
  if (seen.includes(ref[1])) throw new Error(`alias cycle: ${[...seen, ref[1]].join(' -> ')}`);
  const target = tokenAt(file, ref[1]);
  if (!target) throw new Error(`alias ${value} points at no token`);
  const next = resolveAlias(file, target.value, [...seen, ref[1]]);
  return { value: next.value, type: next.type ?? target.type };
}

function colorOf(file: Group, value: Json): Oklch {
  const resolved = resolveAlias(file, value).value;
  if (!isObject(resolved)) throw new Error(`not a color value: ${JSON.stringify(resolved)}`);
  const [l, c, h] = resolved.components as (number | string)[];
  return { l: Number(l), c: Number(c), h: h === 'none' ? null : Number(h), alpha: resolved.alpha === undefined ? 1 : Number(resolved.alpha) };
}

/** What is wrong with a value for its type, or null. Composite parts may be aliases. */
function invalid(file: Group, type: string | undefined, value: Json): string | null {
  const ref = typeof value === 'string' ? value.match(ALIAS) : null;
  if (ref) {
    const target = tokenAt(file, ref[1]);
    if (!target) return `alias ${value} points at no token`;
    try { resolveAlias(file, value); } catch (e) { return (e as Error).message; }
    const targetType = resolveAlias(file, value).type;
    return type && targetType && targetType !== type ? `alias ${value} is a ${targetType}, not a ${type}` : null;
  }
  const dim = (v: Json, units: string[]) => {
    const r = typeof v === 'string' && ALIAS.test(v) ? resolveAlias(file, v).value : v;
    return isObject(r) && typeof r.value === 'number' && units.includes(r.unit as string);
  };
  switch (type) {
    case 'color': {
      if (!isObject(value)) return 'a color is an object';
      if (value.colorSpace !== 'oklch') return `colorSpace ${JSON.stringify(value.colorSpace)}, expected "oklch"`;
      const comps = value.components;
      if (!Array.isArray(comps) || comps.length !== 3) return 'three components';
      const [l, c, h] = comps;
      if (typeof l !== 'number' || l < 0 || l > 1) return `lightness ${l} outside 0..1`;
      if (typeof c !== 'number' || c < 0) return `chroma ${c}`;
      if (!(h === 'none' || (typeof h === 'number' && h >= 0 && h < 360))) return `hue ${h}`;
      if (value.alpha !== undefined && (typeof value.alpha !== 'number' || value.alpha < 0 || value.alpha > 1)) return `alpha ${value.alpha}`;
      if (value.hex !== undefined && !/^#[0-9a-f]{6}$/i.test(String(value.hex))) return `hex ${value.hex}`;
      return null;
    }
    case 'dimension': return dim(value, ['px', 'rem']) ? null : 'a dimension is { value: number, unit: "px" | "rem" }';
    case 'duration': return dim(value, ['ms', 's']) ? null : 'a duration is { value: number, unit: "ms" | "s" }';
    case 'number': return typeof value === 'number' ? null : 'a number';
    case 'cubicBezier': {
      if (!Array.isArray(value) || value.length !== 4 || value.some(v => typeof v !== 'number')) return 'four numbers';
      const [x1, , x2] = value as number[];
      return x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1 ? null : 'x1 and x2 within 0..1';
    }
    case 'fontFamily': return typeof value === 'string' || (Array.isArray(value) && value.every(v => typeof v === 'string')) ? null : 'a name or a list of names';
    case 'fontWeight': return (typeof value === 'number' && value >= 1 && value <= 1000) || typeof value === 'string' ? null : 'a weight';
    case 'shadow': {
      const layers = Array.isArray(value) ? value : [value];
      for (const layer of layers) {
        if (!isObject(layer)) return 'a shadow layer is an object';
        for (const key of ['offsetX', 'offsetY', 'blur', 'spread']) if (!dim(layer[key], ['px', 'rem'])) return `${key} is not a dimension`;
        const colorProblem = invalid(file, 'color', layer.color);
        if (colorProblem) return `color: ${colorProblem}`;
        if (layer.inset !== undefined && typeof layer.inset !== 'boolean') return 'inset is a boolean';
      }
      return null;
    }
    case 'transition': {
      if (!isObject(value)) return 'a transition is an object';
      return invalid(file, 'duration', value.duration) ?? invalid(file, 'duration', value.delay) ?? invalid(file, 'cubicBezier', value.timingFunction);
    }
    default: return `unknown $type ${JSON.stringify(type)}`;
  }
}

// ── generate the file the way the build does ───────────────────────────────────────────────────
let tmp: string;
let file: Group;
let generated: ReturnType<typeof spawnSync>;

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vane-tokens-json-'));
  generated = spawnSync(process.execPath, [require.resolve('tsx/cli'), GENERATOR, path.join(tmp, 'dist/tokens.json')], { cwd: root, encoding: 'utf-8' });
  const out = path.join(tmp, 'dist/tokens.json');
  file = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf-8')) : {};
}, 60_000);

afterAll(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

const ROLE_TOKENS: Record<string, Record<Scheme, string>> = {
  surface: { light: 'color-bg-primary', dark: 'color-bg-primary' },
  'surface-raised': { light: 'color-bg-primary', dark: 'color-bg-raised' },
  'surface-overlay': { light: 'color-bg-primary', dark: 'color-bg-raised' },
  ink: { light: 'color-text-primary', dark: 'color-text-primary' },
  'ink-secondary': { light: 'color-text-secondary', dark: 'color-text-secondary' },
  'ink-tertiary': { light: 'color-text-tertiary', dark: 'color-text-tertiary' },
  'ink-placeholder': { light: 'color-text-secondary', dark: 'color-text-secondary' },
  line: { light: 'color-border-primary', dark: 'color-border-primary' },
  'line-strong': { light: 'color-border-toggle', dark: 'color-border-toggle' },
  selected: { light: 'color-bg-filled-accent', dark: 'color-bg-filled-accent' },
  'on-selected': { light: 'color-text-filled-accent', dark: 'color-text-filled-accent' },
};

// the chart palette of @vaneui/charts, light and dark side
const CHART_PALETTE: Record<Scheme, string[]> = {
  light: ['#155dfc', '#ff6900', '#00bba7', '#fe9a00', '#f6339a', '#00a63e', '#7f22fe', '#e7000b'],
  dark: ['#2b7fff', '#f54900', '#009689', '#e17100', '#f6339a', '#00a63e', '#8e51ff', '#fb2c36'],
};

describe('tokens.json', () => {
  it('is written by scripts/generateDesignTokens.ts, the way the build runs it', () => {
    expect(fs.existsSync(GENERATOR)).toBe(true);
    expect({ status: generated.status, stderr: String(generated.stderr ?? '').slice(0, 500) }).toEqual({ status: 0, stderr: '' });
    expect(Object.keys(file).length).toBeGreaterThan(0);
  });

  it('runs in the build after dist is emptied, so the package always ships a fresh file', () => {
    const build: string = pkg.scripts.build;
    expect(build).toContain('generateDesignTokens');
    expect(build.indexOf('generateDesignTokens')).toBeGreaterThan(build.indexOf('rimraf dist'));
  });

  it('names its tokens and groups as the format allows (no ".", "{", "}" and no leading "$")', () => {
    const names = (group: Group): string[] => Object.entries(group).filter(([k]) => !k.startsWith('$'))
      .flatMap(([k, v]) => [k, ...(isObject(v) && !('$value' in v) ? names(v) : [])]);
    const all = names(file);
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter(n => /[.{}]/.test(n))).toEqual([]);
  });

  it('gives every token a type and a value valid for that type', () => {
    const tokens = tokensOf(file);
    expect(tokens.length).toBeGreaterThan(100);
    const problems = tokens.flatMap(t => {
      const problem = t.type === undefined ? 'no $type' : invalid(file, t.type, t.value);
      return problem ? [`${t.path.join('.')}: ${problem}`] : [];
    });
    expect(problems).toEqual([]);
  });

  it('resolves every alias to a token of the same type, with no cycle', () => {
    const aliases = tokensOf(file).filter(t => typeof t.value === 'string' && ALIAS.test(t.value));
    expect(aliases.length).toBeGreaterThan(0);
    const problems = aliases.flatMap(t => {
      try {
        const target = resolveAlias(file, t.value);
        return t.type && target.type && t.type !== target.type ? [`${t.path.join('.')}: ${t.type} aliases a ${target.type}`] : [];
      } catch (e) {
        return [`${t.path.join('.')}: ${(e as Error).message}`];
      }
    });
    expect(problems).toEqual([]);
  });

  describe.each(SCHEMES)('the %s scheme', (scheme) => {
    it('holds every color of tokens.css with the value the stylesheet gives it', () => {
      const names = [...themeTokens.keys()].filter(n => n.startsWith('color-'));
      if (scheme === 'dark') names.push('color-bg-raised');
      expect(names.length).toBeGreaterThan(80);
      // A value this test cannot read statically (a relative color, color-mix(), a seed with its
      // fallback) is only checked for presence and type here; the file has to resolve it itself.
      let compared = 0;
      const problems = names.flatMap(name => {
        const at = [scheme, 'color', name.slice('color-'.length)];
        const token = tokenAt(file, at);
        if (!token) return [`${at.join('.')} is missing`];
        if (token.type !== 'color') return [`${at.join('.')} is a ${token.type}`];
        let expected: Oklch;
        try {
          expected = cssColor(cssValue(name, scheme));
        } catch {
          return [];
        }
        compared++;
        const actual = colorOf(file, token.value);
        return sameColor(actual, expected) ? [] : [`${at.join('.')}: ${JSON.stringify(actual)} instead of ${JSON.stringify(expected)} (--${name})`];
      });
      expect(problems).toEqual([]);
      // today every color but a handful reads statically (palette steps, hex, oklch)
      expect(compared).toBeGreaterThan(80);
    });

    it('gives the role colors as aliases of the colors they name', () => {
      const problems = Object.entries(ROLE_TOKENS).flatMap(([role, base]) => {
        const at = `${scheme}.color.${role}`;
        const token = tokenAt(file, at);
        if (!token) return [`${at} is missing`];
        if (typeof token.value !== 'string' || !ALIAS.test(token.value)) return [`${at} is ${JSON.stringify(token.value)}, not an alias`];
        const expected = cssColor(cssValue(base[scheme], scheme));
        const actual = colorOf(file, token.value);
        return sameColor(actual, expected) ? [] : [`${at} resolves to ${JSON.stringify(actual)}, not --${base[scheme]}`];
      });
      expect(problems).toEqual([]);
    });

    it('gives the chart palette as color-chart-1 to 8', () => {
      const problems = CHART_PALETTE[scheme].flatMap((hex, i) => {
        const at = `${scheme}.color.chart-${i + 1}`;
        const token = tokenAt(file, at);
        if (!token) return [`${at} is missing`];
        return sameColor(colorOf(file, token.value), hexToOklch(hex)) ? [] : [`${at} is not ${hex}`];
      });
      expect(problems).toEqual([]);
    });

    it('gives the elevation shadows with the alphas of the scheme', () => {
      const [alpha, soft] = scheme === 'light' ? [0.1, 0.06] : [0.4, 0.25];
      const expected = [
        { offsetX: 0, offsetY: 6, blur: 12, spread: -3, alpha },
        { offsetX: 0, offsetY: 2, blur: 4, spread: -1, alpha: soft },
      ];
      for (const name of ['raised', 'overlay', 'dialog']) {
        const token = tokenAt(file, `${scheme}.shadow.${name}`);
        expect({ name, type: token?.type }).toEqual({ name, type: 'shadow' });
        const value = resolveAlias(file, token!.value).value;
        const layers = (Array.isArray(value) ? value : [value]) as Group[];
        const px = (v: Json) => {
          const r = resolveAlias(file, v).value as Group;
          return r.unit === 'rem' ? Number(r.value) * 16 : Number(r.value);
        };
        expect({ name, layers: layers.map(l => ({ offsetX: px(l.offsetX), offsetY: px(l.offsetY), blur: px(l.blur), spread: px(l.spread), alpha: Math.round(colorOf(file, l.color).alpha * 100) / 100 })) })
          .toEqual({ name, layers: expected });
        for (const layer of layers) expect(colorOf(file, layer.color).l).toBeCloseTo(0, 3);
      }
    });
  });

  it('gives the motion tokens as durations and curves', () => {
    const value = (at: string) => {
      const token = tokenAt(file, at);
      return token ? { type: token.type, value: resolveAlias(file, token.value).value } : { missing: at };
    };
    expect({
      fast: value('transition.duration-fast'),
      base: value('transition.duration'),
      slow: value('transition.duration-slow'),
      timing: value('transition.timing'),
      enter: value('transition.timing-enter'),
      exit: value('transition.timing-exit'),
    }).toEqual({
      fast: { type: 'duration', value: { value: 100, unit: 'ms' } },
      base: { type: 'duration', value: { value: 200, unit: 'ms' } },
      slow: { type: 'duration', value: { value: 300, unit: 'ms' } },
      timing: { type: 'cubicBezier', value: [0.215, 0.61, 0.355, 1] },
      enter: { type: 'cubicBezier', value: [0.215, 0.61, 0.355, 1] },
      exit: { type: 'cubicBezier', value: [0.4, 0, 1, 1] },
    });
  });

  it('leaves out the 250ms duration from before the set, which is no part of the motion set', () => {
    // 250ms in @theme from before the set, and read by nothing: the set is the three durations and
    // the three curves above. The key is put together here, never written out whole, nor the CSS
    // name: the Tailwind builds (ui.css, and the e2e pages' own build) scan the repository, and
    // declare a theme variable whose name, or whose utility class, they find in a file.
    const key = ['duration', 'regular'].join('-');
    expect(tokenAt(file, ['transition', key])).toBeUndefined();
    expect(Object.keys(isObject(file.transition) ? file.transition : {})).not.toContain(key);
  });

  it('gives the breakpoints as dimensions', () => {
    for (const [name, rem] of [['mobile', 48], ['tablet', 64], ['desktop', 80]] as const) {
      const token = tokenAt(file, `breakpoint.${name}`);
      expect({ name, type: token?.type, value: token && resolveAlias(file, token.value).value })
        .toEqual({ name, type: 'dimension', value: { value: rem, unit: 'rem' } });
    }
  });
});

describe('the package ships tokens.json', () => {
  it('exports it at @vaneui/ui/tokens.json', () => {
    const target = pkg.exports['./tokens.json'];
    const file = typeof target === 'string' ? target : target?.default;
    expect(file).toBe('./dist/tokens.json');
  });

  it('lists it in the packed tarball', () => {
    // pack a copy of the package with the generated file, the way `npm publish` would see dist
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vane-tokens-pack-'));
    try {
      fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ ...pkg, scripts: {} }, null, 2));
      fs.mkdirSync(path.join(dir, 'dist'));
      fs.copyFileSync(path.join(tmp, 'dist/tokens.json'), path.join(dir, 'dist/tokens.json'));
      const packed = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf-8' });
      expect(packed.status).toBe(0);
      const files: string[] = JSON.parse(packed.stdout)[0].files.map((f: { path: string }) => f.path);
      expect(files).toContain('dist/tokens.json');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
