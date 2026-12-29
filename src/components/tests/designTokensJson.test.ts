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
    case 'typography': {
      if (!isObject(value)) return 'a typography token is an object';
      return invalid(file, 'fontFamily', value.fontFamily) ?? invalid(file, 'dimension', value.fontSize)
        ?? invalid(file, 'fontWeight', value.fontWeight) ?? invalid(file, 'dimension', value.letterSpacing)
        ?? invalid(file, 'number', value.lineHeight);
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

// the chart palette of @vaneui/charts, light and dark side, as tokens.css gives it (--vane-chart-1 to 8,
// which --color-chart-1 to 8 read): the file holds what the stylesheet holds, whatever the colors are
const CHART_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];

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
      // the neutral ramp is exported once, as primitives (the block "the neutral ramp" below); the
      // raised surface is in both schemes (an alias of bg-primary in the light one, which leaves it unset)
      const names = [...themeTokens.keys()].filter(n => n.startsWith('color-') && !n.startsWith('color-neutral-'));
      names.push('color-bg-raised');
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
          expected = cssColor(cssValue(name === 'color-bg-raised' && scheme === 'light' ? 'color-bg-primary' : name, scheme));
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

    it('gives the chart palette as color-chart-1 to 8, with the values tokens.css gives it', () => {
      const problems = CHART_SLOTS.flatMap(n => {
        const at = `${scheme}.color.chart-${n}`;
        const css = cssValue(`vane-chart-${n}`, scheme);
        const token = tokenAt(file, at);
        if (!token) return [`${at} is missing`];
        return sameColor(colorOf(file, token.value), cssColor(css)) ? [] : [`${at} is not ${css}`];
      });
      expect(problems).toEqual([]);
    });

    // Elevation reads as height: a Popup or a Menu sits above a Card, a Modal above both. So the
    // three shadows differ and rise from raised to overlay to dialog, in offset and in blur; raised
    // stays the md layout shadow a <Card shadow> paints, and every layer is black at the scheme's
    // alphas (the dark scheme's are stronger, or the shadow does not show on a dark page).
    it('gives the elevation shadows, rising from raised to overlay to dialog', () => {
      const px = (v: Json) => {
        const r = resolveAlias(file, v).value as Group;
        return r.unit === 'rem' ? Number(r.value) * 16 : Number(r.value);
      };
      const layersOf = (name: string) => {
        const token = tokenAt(file, `${scheme}.shadow.${name}`);
        expect({ name, type: token?.type }).toEqual({ name, type: 'shadow' });
        const value = resolveAlias(file, token!.value).value;
        return ((Array.isArray(value) ? value : [value]) as Group[]).map(l => ({
          offsetX: px(l.offsetX), offsetY: px(l.offsetY), blur: px(l.blur), spread: px(l.spread),
          alpha: Math.round(colorOf(file, l.color).alpha * 100) / 100, l: colorOf(file, l.color).l,
        }));
      };
      const [alpha, soft] = scheme === 'light' ? [0.1, 0.06] : [0.4, 0.25];
      expect(layersOf('raised').map(({ l: _l, ...rest }) => rest)).toEqual([
        { offsetX: 0, offsetY: 6, blur: 12, spread: -3, alpha },
        { offsetX: 0, offsetY: 2, blur: 4, spread: -1, alpha: soft },
      ]);
      const depth = (name: string) => {
        const layers = layersOf(name);
        for (const layer of layers) expect(layer.l).toBeCloseTo(0, 3);
        return { offsetY: Math.max(...layers.map(l => l.offsetY)), blur: Math.max(...layers.map(l => l.blur)) };
      };
      const [raised, overlay, dialog] = ['raised', 'overlay', 'dialog'].map(depth);
      expect({ overlayOffset: overlay.offsetY > raised.offsetY, overlayBlur: overlay.blur > raised.blur })
        .toEqual({ overlayOffset: true, overlayBlur: true });
      expect({ dialogOffset: dialog.offsetY > overlay.offsetY, dialogBlur: dialog.blur > overlay.blur })
        .toEqual({ dialogOffset: true, dialogBlur: true });
    });
  });

  it('gives the elevation shadows stronger alphas in the dark scheme than in the light one', () => {
    for (const name of ['raised', 'overlay', 'dialog']) {
      const maxAlpha = (scheme: Scheme) => {
        const value = resolveAlias(file, tokenAt(file, `${scheme}.shadow.${name}`)!.value).value;
        return Math.max(...((Array.isArray(value) ? value : [value]) as Group[]).map(l => colorOf(file, l.color).alpha));
      };
      expect({ name, darker: maxAlpha('dark') > maxAlpha('light') }).toEqual({ name, darker: true });
    }
  });

  // A tool that reads one scheme finds every token it found in the other: the light scheme holds
  // the raised surface too (the light page leaves it unset, so it is the page color, bg-primary).
  it('holds the same color and shadow keys in the light and the dark scheme', () => {
    const keys = (scheme: Scheme, group: string) => {
      const g = isObject(file[scheme]) ? (file[scheme] as Group)[group] : undefined;
      return isObject(g) ? Object.keys(g).filter(k => !k.startsWith('$')).sort() : [];
    };
    for (const group of ['color', 'shadow']) {
      const light = keys('light', group);
      const dark = keys('dark', group);
      expect({ group, onlyLight: light.filter(k => !dark.includes(k)), onlyDark: dark.filter(k => !light.includes(k)) })
        .toEqual({ group, onlyLight: [], onlyDark: [] });
    }
  });

  it('gives light.color.bg-raised as an alias of light.color.bg-primary', () => {
    expect(tokenAt(file, 'light.color.bg-raised')?.value).toBe('{light.color.bg-primary}');
  });

  // The hover and pressed tints are not what a browser with relative colors paints: there the
  // components move their own background one lightness step. A reader of the file has to be told, or
  // they build hover states the components never show. Each tint says it is the fallback; how the
  // step is made is told once, on a group that holds them (the scheme's colors, the scheme, or the
  // file), not in 64 copies of one paragraph.
  it('describes the hover and pressed tints as the fallback, and tells once, on their group, how the painted step is made', () => {
    const problems = SCHEMES.flatMap(scheme => {
      const group = isObject(file[scheme]) && isObject((file[scheme] as Group).color) ? (file[scheme] as Group).color as Group : {};
      const names = Object.keys(group).filter(k => /^bg-(filled-)?(hover|active)(-|$)/.test(k));
      if (names.length === 0) return [`${scheme}.color holds no hover or pressed token`];
      const perToken = names.flatMap(name => {
        const desc = isObject(group[name]) ? (group[name] as Group).$description : undefined;
        return typeof desc === 'string' && /fallback/i.test(desc) ? [] : [`${scheme}.color.${name}: $description ${JSON.stringify(desc)} does not say it is the fallback`];
      });
      const told = [`${scheme}.color`, scheme, ''].some(at => {
        const desc = at ? descriptionAt(at) : (typeof file.$description === 'string' ? file.$description : '');
        return /hover/i.test(desc) && /press/i.test(desc) && /lightness/i.test(desc) && /step/i.test(desc);
      });
      return [...perToken, ...(told ? [] : [`no group around ${scheme}.color tells how the hover and pressed step is made`])];
    });
    expect(problems).toEqual([]);
  });

  it('names no source file in a $description: a reader of the file has no rules.css, tokens.css or generator script', () => {
    const named: string[] = [];
    const walk = (node: Json | undefined, at: string[]) => {
      if (!isObject(node)) return;
      if (typeof node.$description === 'string' && /\b[\w./-]+\.(css|tsx?|mjs|cjs)\b/.test(node.$description)) {
        named.push(`${at.join('.') || '(the file)'}: ${node.$description.match(/\b[\w./-]+\.(css|tsx?|mjs|cjs)\b/)![0]}`);
      }
      for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...at, key]);
    };
    walk(file, []);
    expect(named).toEqual([]);
  });

  it('repeats no long explanation token by token: a text over 60 characters appears at most 5 times', () => {
    const count = new Map<string, number>();
    const walk = (node: Json | undefined) => {
      if (!isObject(node)) return;
      if (typeof node.$description === 'string' && node.$description.length > 60) count.set(node.$description, (count.get(node.$description) ?? 0) + 1);
      for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child);
    };
    walk(file);
    expect([...count].filter(([, n]) => n > 5).map(([text, n]) => `${n} times: ${text.slice(0, 80)}...`)).toEqual([]);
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

// ── the groups beyond color, shadow, motion and breakpoints ──────────────────────────────────
//
// What a design tool or a native app needs to draw a screen that matches the components: the type
// scale, spacing, corners, control heights, stacking order, the disabled dimming, border and focus
// ring widths. The values these tokens hold are compared with what the components paint in
// e2e/token-export.spec.ts; here the file is read for their presence, type and order.
//
// Paths: typography.fontFamily.{sans,heading,mono}, typography.fontWeight.<name>,
// typography.{text,title,section-title,page-title}.{xs..xl}.{base,tablet,mobile} (composite
// typography tokens; `base` from 1024px up, `tablet` 768 to 1023px, `mobile` below 768px: the
// tiers were named `desktop`, `tablet` and `mobile`, and `desktop` read as 1280px and up, where
// the `desktop` breakpoint starts, while the tier starts at 1024px), spacing.base and spacing.<step>, radius.surface.{xs..xl},
// radius.control.{xs..xl}, controlHeight.{xs..xl}, zIndex.<name> (one per --z-<name>),
// opacity.disabled, borderWidth.default, focusRing.width.

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
/** The type scale's tiers by screen width (base: 1024px and up). */
const BREAKPOINTS = ['base', 'tablet', 'mobile'] as const;
const TYPE_COMPONENTS = ['text', 'title', 'section-title', 'page-title'] as const;

/** A dimension token's value in px (a rem is 16px), or NaN when it is no dimension. */
function pxOf(at: string): number {
  const token = tokenAt(file, at);
  if (!token) return NaN;
  const v = resolveAlias(file, token.value).value;
  if (!isObject(v) || typeof v.value !== 'number') return NaN;
  return v.unit === 'rem' ? v.value * 16 : v.unit === 'px' ? v.value : NaN;
}
const typeOf = (at: string) => tokenAt(file, at)?.type;
/** The `$description` of the token or group at a dotted path ('' when it has none). */
function descriptionAt(at: string): string {
  let node: Json | undefined = file;
  for (const part of at.split('.')) node = isObject(node) ? (node as Group)[part] : undefined;
  return isObject(node) && typeof (node as Group).$description === 'string' ? (node as Group).$description as string : '';
}

describe('tokens.json: type, spacing, corners, heights, layers and widths', () => {
  it('gives the font families of the sans, heading and mono text', () => {
    expect(['sans', 'heading', 'mono'].map(n => [n, typeOf(`typography.fontFamily.${n}`)]))
      .toEqual([['sans', 'fontFamily'], ['heading', 'fontFamily'], ['mono', 'fontFamily']]);
  });

  it('gives the font weights the components use, regular, medium and semibold among them', () => {
    const group = isObject(file.typography) && isObject((file.typography as Group).fontWeight) ? (file.typography as Group).fontWeight as Group : {};
    const weights = Object.keys(group).filter(k => !k.startsWith('$'))
      .map(k => tokenAt(file, `typography.fontWeight.${k}`)).filter(t => t?.type === 'fontWeight')
      .map(t => resolveAlias(file, t!.value).value);
    expect(weights).toEqual(expect.arrayContaining([400, 500, 600]));
  });

  it('gives the size and line height of Text, Title, SectionTitle and PageTitle at every size and breakpoint', () => {
    const problems = TYPE_COMPONENTS.flatMap(c => SIZES.flatMap(size => BREAKPOINTS.flatMap(bp => {
      const at = `typography.${c}.${size}.${bp}`;
      const token = tokenAt(file, at);
      if (!token) return [`${at} is missing`];
      if (token.type !== 'typography') return [`${at} is a ${token.type}, not a typography token`];
      return [];
    })));
    expect(problems).toEqual([]);
  });

  it('names the tiers of the type scale base, tablet and mobile, and no tier desktop', () => {
    const problems = TYPE_COMPONENTS.flatMap(c => SIZES.flatMap(size => {
      const group = isObject(file.typography) && isObject((file.typography as Group)[c]) && isObject(((file.typography as Group)[c] as Group)[size])
        ? ((file.typography as Group)[c] as Group)[size] as Group : {};
      const tiers = Object.keys(group).filter(k => !k.startsWith('$'));
      return tiers.join(',') === BREAKPOINTS.join(',') ? [] : [`typography.${c}.${size}: ${tiers.join(', ') || 'no tiers'}`];
    }));
    expect(problems).toEqual([]);
  });

  it('says the width range of each tier in its description, and pairs no desktop with 1024px', () => {
    /** what each tier's description must hold: the widths it starts and ends at */
    const RANGE: Record<typeof BREAKPOINTS[number], RegExp[]> = {
      base: [/1024\s*px/, /\b(and|or) (up|wider|above)\b|\bup\b|\bfrom 1024/i],
      tablet: [/768/, /1023\s*px|below 1024\s*px|under 1024\s*px|up to 1023/i],
      mobile: [/768\s*px/, /\b(below|under|narrower than|up to 767)\b/i],
    };
    const problems = TYPE_COMPONENTS.flatMap(c => SIZES.flatMap(size => BREAKPOINTS.flatMap(bp => {
      const at = `typography.${c}.${size}.${bp}`;
      const desc = descriptionAt(at);
      const misses = RANGE[bp].filter(re => !re.test(desc));
      return misses.length ? [`${at}: $description ${JSON.stringify(desc)} does not give its width range`] : [];
    })));
    expect(problems).toEqual([]);
    expect(descriptionAt('typography')).not.toMatch(/desktop[^.;)]*1024|1024[^.;)]*desktop/i);
  });

  it('does not say in the description of radius.surface that an Alert takes a Card\'s corner', () => {
    // an Alert has a tighter corner than a Card of its size; naming it is fine as the exception
    const desc = descriptionAt('radius.surface');
    expect(desc).toMatch(/\bCard\b/);
    if (/\bAlert\b/.test(desc)) expect(desc).toMatch(/\b(except|but|own|tighter|smaller|not)\b/i);
  });

  it('says in the description of radius.scale what the scale changes: no control above about 0.84, the surfaces only above 1, everything below 1', () => {
    const desc = descriptionAt('radius.scale');
    expect({
      'no control changes above about 0.84': /0\.84/.test(desc) && /control/i.test(desc),
      'above 1 rounds the surfaces only': /(above|over|more than|past) 1\b/i.test(desc) && /surface/i.test(desc),
      'below 1 sharpens everything': /(below|under|less than) 1\b/i.test(desc) && /sharpen/i.test(desc),
    }).toEqual({
      'no control changes above about 0.84': true,
      'above 1 rounds the surfaces only': true,
      'below 1 sharpens everything': true,
    });
  });

  it('runs each type scale up from xs to xl at every breakpoint', () => {
    const problems = TYPE_COMPONENTS.flatMap(c => BREAKPOINTS.flatMap(bp => {
      const sizes = SIZES.map(size => {
        const token = tokenAt(file, `typography.${c}.${size}.${bp}`);
        const v = token && resolveAlias(file, token.value).value;
        const fs = isObject(v) ? resolveAlias(file, v.fontSize).value : undefined;
        return isObject(fs) && typeof fs.value === 'number' ? (fs.unit === 'rem' ? fs.value * 16 : fs.value) : NaN;
      });
      const rises = sizes.every((v, i) => !Number.isNaN(v) && (i === 0 || v >= sizes[i - 1])) && sizes[4] > sizes[0];
      return rises ? [] : [`typography.${c}.*.${bp}: ${sizes.join(' / ')}px`];
    }));
    expect(problems).toEqual([]);
  });

  /** The font size (px) and line height (px, the ratio times the size) of a type token. */
  function typeMetrics(at: string): { fontSize: number; line: number } {
    const token = tokenAt(file, at);
    const v = token && resolveAlias(file, token.value).value;
    if (!isObject(v)) return { fontSize: NaN, line: NaN };
    const fs = resolveAlias(file, v.fontSize).value;
    const fontSize = isObject(fs) && typeof fs.value === 'number' ? (fs.unit === 'rem' ? fs.value * 16 : fs.unit === 'px' ? fs.value : NaN) : NaN;
    const ratio = Number(resolveAlias(file, v.lineHeight).value);
    return { fontSize, line: fontSize * ratio };
  }

  it('sets the lines of Text, Title, SectionTitle and PageTitle in whole pixels on the 4px grid at every size and breakpoint', () => {
    // CLAUDE.md: "lines on the 4px grid, in whole pixels at every width". A fractional line (25.2px)
    // is drawn on a different pixel by each engine and puts the next line off the grid; a design
    // tool that reads the token draws it the same way. The ratio is written to four decimals, so a
    // whole line comes out within a hundredth of a pixel.
    const problems = TYPE_COMPONENTS.flatMap(c => BREAKPOINTS.flatMap(bp => SIZES.flatMap(size => {
      const at = `typography.${c}.${size}.${bp}`;
      const { fontSize, line } = typeMetrics(at);
      const onGrid = Number.isFinite(line) && Math.abs(line - Math.round(line)) < 0.01 && Math.round(line) % 4 === 0;
      return onGrid ? [] : [`${at}: ${fontSize}px on a ${Math.round(line * 100) / 100}px line`];
    })));
    expect(problems).toEqual([]);
  });

  it('sets every size of each type scale apart from the next at every breakpoint: no two sizes alike', () => {
    // CLAUDE.md: "every size is a step apart from the next". Two sizes that paint the same text are
    // one size under two names, on a phone as on a desktop.
    const problems = TYPE_COMPONENTS.flatMap(c => BREAKPOINTS.flatMap(bp => {
      const sizes = SIZES.map(size => typeMetrics(`typography.${c}.${size}.${bp}`).fontSize);
      const apart = sizes.every((v, i) => Number.isFinite(v) && (i === 0 || v > sizes[i - 1]));
      return apart ? [] : [`typography.${c}.*.${bp}: ${sizes.join(' / ')}px`];
    }));
    expect(problems).toEqual([]);
  });

  it('gives no line of a type scale shorter than its text', () => {
    // a line height under the font size draws the lines of a wrapped heading into each other
    const problems = TYPE_COMPONENTS.flatMap(c => BREAKPOINTS.flatMap(bp => SIZES.flatMap(size => {
      const at = `typography.${c}.${size}.${bp}`;
      const { fontSize, line } = typeMetrics(at);
      return line >= fontSize ? [] : [`${at}: ${fontSize}px on a ${Math.round(line * 100) / 100}px line`];
    })));
    expect(problems).toEqual([]);
  });

  it('gives the spacing base, 4px, and steps on it', () => {
    expect(pxOf('spacing.base')).toBe(4);
    const group = isObject(file.spacing) ? file.spacing as Group : {};
    const steps = Object.keys(group).filter(k => !k.startsWith('$') && k !== 'base').map(k => pxOf(`spacing.${k}`));
    expect(steps.length).toBeGreaterThanOrEqual(5);
    expect(steps.filter(v => !(v > 0) || Math.abs(v / 4 - Math.round(v / 4)) > 1e-6)).toEqual([]);
  });

  it('does not say in the description of spacing that every padding, gap or size is a step of the base', () => {
    // most paddings and gaps are steps of it, but not all: a control's side padding follows its
    // height, and a Checkbox (15px at sm) or a Tooltip's text are off the 4px steps. A reader who
    // builds a matching part from the steps alone would miss those, so the claim may say "most".
    const desc = descriptionAt('spacing');
    expect(desc).not.toBe('');
    // "every padding, gap and size", "all paddings", "each gap" (but not "at every size")
    const universal = desc.match(/(?<!\b(?:at|in|for)\s)\b(?:every|all|each|any)\s+(?:of\s+)?(?:the\s+)?(?:paddings?|gaps?|sizes?)\b/i);
    expect(universal?.[0] ?? null).toBeNull();
    // a padding or gap named without a quantifier ("the base paddings and gaps multiply") claims it of all of them too
    if (/\b(?:paddings?|gaps?)\b/i.test(desc)) expect(desc).toMatch(/\b(?:most|many|some|usually|except|but|not)\b/i);
  });

  it('gives the corner of a surface and of a control at every size, rising with the size', () => {
    for (const kind of ['surface', 'control']) {
      const values = SIZES.map(size => pxOf(`radius.${kind}.${size}`));
      expect({ kind, all: values.every(v => v >= 0) }).toEqual({ kind, all: true });
      expect({ kind, rising: values.every((v, i) => i === 0 || v >= values[i - 1]) && values[4] > values[0] }).toEqual({ kind, rising: true });
    }
  });

  it('gives the height of a control at every size, rising with the size', () => {
    const values = SIZES.map(size => pxOf(`controlHeight.${size}`));
    expect(values.every((v, i) => v > 0 && (i === 0 || v > values[i - 1]))).toBe(true);
  });

  it('gives every z-index of tokens.css as a number with its value', () => {
    // the names are read from tokens.css, never written out here: the Tailwind builds scan the
    // repository and declare a theme variable whose name they find in a file
    const zs = [...tokensCss.matchAll(/^\s*--z-([a-z0-9-]+):\s*([^;]+);/gm)].map(m => [m[1], Number(m[2])] as const);
    expect(zs.length).toBeGreaterThan(0);
    const problems = zs.flatMap(([name, value]) => {
      const token = tokenAt(file, `zIndex.${name}`);
      if (!token) return [`zIndex.${name} is missing`];
      const v = resolveAlias(file, token.value).value;
      return token.type === 'number' && v === value ? [] : [`zIndex.${name} is ${JSON.stringify(v)} (${token.type}), not ${value}`];
    });
    expect(problems).toEqual([]);
  });

  it('gives the disabled opacity as a number with the value of --disabled-opacity', () => {
    const css = themeTokens.get('disabled-opacity') ?? '';
    const expected = /%$/.test(css) ? parseFloat(css) / 100 : parseFloat(css);
    const token = tokenAt(file, 'opacity.disabled');
    expect({ type: token?.type, value: token && resolveAlias(file, token.value).value }).toEqual({ type: 'number', value: expected });
  });

  it('gives the border width and the focus ring width as dimensions', () => {
    expect({ border: pxOf('borderWidth.default') > 0, ring: pxOf('focusRing.width') > 0 }).toEqual({ border: true, ring: true });
  });
});

// ── every public token of tokens.css is in the file ─────────────────────────────────────────
//
// A custom property tokens.css declares in an @theme block is public (a consumer's Tailwind build
// turns it into utilities and an app can read it), so a reader of tokens.json finds it too: under
// the path its group gives it (--color-*, --shadow-*, --transition-*, --breakpoint-*, --z-*), or
// as a token whose `$extensions["com.vaneui"].css` names it. The ones below are the components'
// internal units, no tokens a page reads.
const INTERNAL = new Set([
  'aspect-ratio', 'br-unit', 'fs-unit', 'gap-unit', 'lh', 'py-unit', 'size-unit', 'fs-em', 'fs-base',
  'max-height', 'modal-max-height',
  ['transition', 'duration', 'regular'].join('-'), // the 250ms duration from before the motion set
]);
// The shadow color and alphas (an app composes its own shadows from them) and the font-size units of
// the five sizes (--fs-unit-xs to xl, what every size step multiplies) are public: tokens.json holds them.
const isInternal = (name: string) => INTERNAL.has(name) || /^vane-/.test(name);

describe('tokens.json holds every public token of tokens.css', () => {
  const themeBlocks = [...tokensCss.matchAll(/^@theme[^{]*\{([\s\S]*?)\n\}/gm)].map(m => m[1]);
  const publicNames = [...new Set(themeBlocks.flatMap(b => [...b.matchAll(/^\s*--([a-z0-9-]+):/gm)].map(m => m[1])))].filter(n => !isInternal(n));

  const marked = (name: string) => {
    const walk = (group: Json): boolean => {
      if (!isObject(group)) return false;
      const ext = isObject(group.$extensions) ? (group.$extensions as Group)['com.vaneui'] : undefined;
      if (isObject(ext) && ext.css === `--${name}`) return true;
      return Object.entries(group).some(([k, v]) => !k.startsWith('$') && walk(v));
    };
    return walk(file);
  };
  const byPath = (name: string): boolean => {
    const rest = (prefix: string) => name.slice(prefix.length);
    if (name.startsWith('color-neutral-')) return tokensOf(file).some(t => !['light', 'dark'].includes(t.path[0]) && t.path.slice(-2).join('.') === `neutral.${rest('color-neutral-')}`);
    if (name.startsWith('color-')) return SCHEMES.every(s => tokenAt(file, [s, 'color', rest('color-')]));
    if (name.startsWith('shadow-')) return SCHEMES.every(s => tokenAt(file, [s, 'shadow', rest('shadow-')]));
    if (name.startsWith('transition-')) return !!tokenAt(file, ['transition', rest('transition-')]);
    if (name.startsWith('breakpoint-')) return !!tokenAt(file, ['breakpoint', rest('breakpoint-')]);
    if (name.startsWith('z-')) return !!tokenAt(file, ['zIndex', rest('z-')]);
    return false;
  };

  it('finds the public tokens of the @theme blocks', () => {
    expect(publicNames.length).toBeGreaterThan(100);
  });

  it('exports each of them, under its group or marked with its CSS name', () => {
    expect(publicNames.filter(name => !byPath(name) && !marked(name)).map(n => `--${n}`)).toEqual([]);
  });
});

// ── the neutral ramp: primitives, and the grays as aliases of them ───────────────────────────
describe('tokens.json gives the neutral ramp as primitives', () => {
  const isNeutral = (t: Token) => !['light', 'dark'].includes(t.path[0]) && t.path.length >= 2 && t.path[t.path.length - 2] === 'neutral';

  it('holds the eleven steps 50 to 950 outside the schemes, as colors', () => {
    const steps = tokensOf(file).filter(isNeutral);
    const names = steps.map(t => t.path[t.path.length - 1]);
    expect(['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].filter(s => !names.includes(s))).toEqual([]);
    expect(steps.filter(t => t.type !== 'color').map(t => t.path.join('.'))).toEqual([]);
  });

  it('gives every gray of both schemes as an alias that ends at a step of the ramp', () => {
    /** The paths an alias passes through on its way to a value. */
    const chain = (value: Json, seen: string[] = []): string[] => {
      const ref = typeof value === 'string' ? value.match(ALIAS) : null;
      if (!ref || seen.includes(ref[1])) return seen;
      const target = tokenAt(file, ref[1]);
      return target ? chain(target.value, [...seen, ref[1]]) : [...seen, ref[1]];
    };
    const neutralPaths = new Set(tokensOf(file).filter(isNeutral).map(t => t.path.join('.')));
    expect(neutralPaths.size).toBeGreaterThan(0);
    let grays = 0;
    const problems = tokensOf(file).filter(t => ['light', 'dark'].includes(t.path[0]) && t.path[1] === 'color' && t.type === 'color').flatMap(t => {
      let c: Oklch;
      try { c = colorOf(file, t.value); } catch { return []; }
      if (c.c >= 0.002 || c.alpha < 1 || c.l >= 0.999 || c.l <= 0.001) return [];
      grays++;
      return chain(t.value).some(p => neutralPaths.has(p)) ? [] : [`${t.path.join('.')} is ${JSON.stringify(t.value)}, no alias of the ramp`];
    });
    expect(grays).toBeGreaterThan(20);
    expect(problems).toEqual([]);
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

// ── what the file was missing: the more-contrast tier, both scrims, the shadow parts, the
//    font-size units, the serif stack, the Container widths, the surface padding, and the CSS
//    names of the motion and breakpoint tokens ────────────────────────────────────────────────
//
// Paths (new):
//   moreContrast.light.color.<name>, moreContrast.dark.color.<name>   (--color-<name> under prefers-contrast: more)
//   overlay.background.light, overlay.background.dark                 (--overlay-bg in each scheme)
//   containerWidth.<size>                                             (a Container's max-width)
//   surfacePadding.<size>.<base|tablet|mobile>                        (a Card's padding)
//   typography.fontFamily.serif                                       (--font-serif)
// The shadow parts and the font-size units are found by their CSS name (`$extensions`), wherever
// the file puts them.

/** The rules of the MORE CONTRAST block of tokens.css: the light values (`:root, :host`) and the pairs. */
function moreContrastBlock(): { light: Map<string, string>; pairs: Map<string, string> } {
  const start = tokensCss.indexOf('@media (prefers-contrast: more)');
  if (start < 0) throw new Error('tokens.css has no @media (prefers-contrast: more) block');
  let depth = 0;
  let end = start;
  for (let i = tokensCss.indexOf('{', start); i < tokensCss.length; i++) {
    if (tokensCss[i] === '{') depth++;
    if (tokensCss[i] === '}' && --depth === 0) { end = i; break; }
  }
  const inner = tokensCss.slice(tokensCss.indexOf('{', start) + 1, end);
  const ruleList = [...inner.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ selectors: m[1].split(',').map(x => x.trim()), body: m[2] }));
  const light = ruleList.find(r => r.selectors.join() === ':root,:host');
  const pair = ruleList.find(r => r.selectors.includes('[data-theme="dark"]'));
  return { light: declarations(light?.body ?? ''), pairs: declarations(pair?.body ?? '') };
}

/** Every token whose `$extensions["com.vaneui"].css` names the property, with its path. */
function tokensNamed(css: string): Token[] {
  const out: Token[] = [];
  const walk = (node: Json | undefined, at: string[], inherited?: string) => {
    if (!isObject(node)) return;
    const type = typeof node.$type === 'string' ? node.$type : inherited;
    if ('$value' in node) {
      const ext = isObject(node.$extensions) ? (node.$extensions as Group)['com.vaneui'] : undefined;
      if (isObject(ext) && ext.css === css) out.push({ path: at, type, value: node.$value });
      return;
    }
    for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...at, key], type);
  };
  walk(file, []);
  return out;
}
const cssOf = (at: string): string | undefined => {
  let node: Json | undefined = file;
  for (const part of at.split('.')) node = isObject(node) ? (node as Group)[part] : undefined;
  const ext = isObject(node) && isObject((node as Group).$extensions) ? ((node as Group).$extensions as Group)['com.vaneui'] : undefined;
  return isObject(ext) && typeof ext.css === 'string' ? ext.css : undefined;
};

describe('tokens.json: the more-contrast tier', () => {
  const block = moreContrastBlock();
  const names = [...block.light.keys()].filter(n => n.startsWith('color-'));
  const sideOf = (name: string, scheme: Scheme) => {
    const pair = block.pairs.get(name) ?? '';
    const m = pair.match(/^light-dark\((.+), (.+)\)$/);
    return scheme === 'light' ? block.light.get(name)! : (m ? m[2] : pair);
  };

  it('finds the colors the block changes (the secondary and tertiary text, the borders, the toggle edges)', () => {
    expect(names).toEqual(expect.arrayContaining(['color-text-secondary', 'color-text-tertiary', 'color-border-primary', 'color-border-form', 'color-border-toggle']));
  });

  it.each(SCHEMES)('gives each of them under moreContrast.%s.color, with the value the block gives it', (scheme) => {
    const problems = names.flatMap(name => {
      const at = `moreContrast.${scheme}.color.${name.slice('color-'.length)}`;
      const token = tokenAt(file, at);
      if (!token) return [`${at} is missing`];
      if (token.type !== 'color') return [`${at} is a ${token.type}, not a color`];
      const css = followVar(sideOf(name, scheme), scheme, new Set());
      return sameColor(colorOf(file, token.value), cssColor(css)) ? [] : [`${at} is not ${css}`];
    });
    expect(problems).toEqual([]);
  });

  it('gives the role colors that read them (ink-secondary, ink-tertiary, ink-placeholder, line, line-strong) as aliases into the tier', () => {
    const problems = SCHEMES.flatMap(scheme => Object.entries(ROLE_TOKENS)
      .filter(([, target]) => names.includes(target[scheme]))
      .flatMap(([role, target]) => {
        const at = `moreContrast.${scheme}.color.${role}`;
        const token = tokenAt(file, at);
        const expected = `{moreContrast.${scheme}.color.${target[scheme].slice('color-'.length)}}`;
        return token?.value === expected ? [] : [`${at} is ${JSON.stringify(token?.value)}, expected ${expected}`];
      }));
    expect(problems).toEqual([]);
  });

  it('holds the same keys in both schemes, and says when it applies', () => {
    const keys = (scheme: Scheme) => {
      const g = isObject(file.moreContrast) && isObject((file.moreContrast as Group)[scheme]) && isObject(((file.moreContrast as Group)[scheme] as Group).color)
        ? ((file.moreContrast as Group)[scheme] as Group).color as Group : {};
      return Object.keys(g).filter(k => !k.startsWith('$')).sort();
    };
    expect(keys('light').length).toBeGreaterThan(0);
    expect(keys('dark')).toEqual(keys('light'));
    expect(descriptionAt('moreContrast')).toMatch(/prefers-contrast:\s*more|more contrast/i);
  });
});

describe('tokens.json: the scrim, the shadow parts, the font-size units and the serif stack', () => {
  it('gives the scrim of both schemes: overlay.background.light at 50% black and overlay.background.dark at 70%', () => {
    const scrim = (scheme: Scheme) => {
      const token = tokenAt(file, `overlay.background.${scheme}`);
      if (!token) return { missing: `overlay.background.${scheme}` };
      const c = colorOf(file, token.value);
      return { type: token.type, black: c.l < 0.01 && c.c < 0.01, alpha: Math.round(c.alpha * 100) / 100, css: cssOf(`overlay.background.${scheme}`) };
    };
    expect({ light: scrim('light'), dark: scrim('dark') }).toEqual({
      light: { type: 'color', black: true, alpha: 0.5, css: '--overlay-bg' },
      dark: { type: 'color', black: true, alpha: 0.7, css: '--overlay-bg' },
    });
  });

  it('gives --shadow-color as a color, black', () => {
    const tokens = tokensNamed('--shadow-color');
    expect(tokens.length).toBeGreaterThan(0);
    for (const t of tokens) {
      const c = t.type === 'color' ? colorOf(file, t.value) : undefined;
      expect({ at: t.path.join('.'), type: t.type, black: !!c && c.l < 0.01 && c.c < 0.01 }).toEqual({ at: t.path.join('.'), type: 'color', black: true });
    }
  });

  it.each([
    ['--shadow-alpha', { light: 0.1, dark: 0.4 }],
    ['--shadow-alpha-soft', { light: 0.06, dark: 0.25 }],
  ] as const)('gives %s as a number in each scheme, with the alpha of that scheme', (css, alphas) => {
    const tokens = tokensNamed(css);
    const inScheme = (scheme: Scheme) => tokens.filter(t => t.path.includes(scheme)).map(t => ({ type: t.type, value: resolveAlias(file, t.value).value }));
    expect({ light: inScheme('light'), dark: inScheme('dark') }).toEqual({
      light: [{ type: 'number', value: alphas.light }],
      dark: [{ type: 'number', value: alphas.dark }],
    });
  });

  it('gives the font-size unit of each size (--fs-unit-xs to xl) as a number with its value', () => {
    const units = SIZES.map(size => {
      const tokens = tokensNamed(`--fs-unit-${size}`);
      return { size, found: tokens.length, type: tokens[0]?.type, value: tokens[0] && resolveAlias(file, tokens[0].value).value };
    });
    expect(units).toEqual(SIZES.map(size => ({ size, found: 1, type: 'number', value: Number(themeTokens.get(`fs-unit-${size}`)) })));
  });

  it('gives the serif stack of fontSerif as typography.fontFamily.serif, named --font-serif', () => {
    const token = tokenAt(file, 'typography.fontFamily.serif');
    const tailwindSerif = (palette.get('font-serif') ?? '').split(',')[0].trim().replace(/^["']|["']$/g, '');
    const value = token && resolveAlias(file, token.value).value;
    const first = Array.isArray(value) ? String(value[0]) : String(value ?? '').split(',')[0].trim();
    expect({ type: token?.type, css: cssOf('typography.fontFamily.serif'), first }).toEqual({ type: 'fontFamily', css: '--font-serif', first: tailwindSerif });
  });
});

describe('tokens.json: Container widths and surface padding', () => {
  it('gives containerWidth.xs to xl, the max-width of a Container at each size, named by its custom property', () => {
    const widths = SIZES.map(size => ({ size, type: typeOf(`containerWidth.${size}`), px: pxOf(`containerWidth.${size}`), css: cssOf(`containerWidth.${size}`) }));
    const CONTAINER: Record<string, string> = { xs: '3xl', sm: '4xl', md: '5xl', lg: '6xl', xl: '7xl' };
    expect(widths).toEqual(SIZES.map(size => ({
      size, type: 'dimension', px: parseFloat(palette.get(`container-${CONTAINER[size]}`) ?? 'NaN') * 16, css: `--container-${CONTAINER[size]}`,
    })));
  });

  it('gives surfacePadding at every size and tier: the padding of a Card (12/16/24/32/40 from 1024px up, 12/16/20/24/32 on a tablet, 8/12/16/20/24 on a phone)', () => {
    const PADDING = { base: [12, 16, 24, 32, 40], tablet: [12, 16, 20, 24, 32], mobile: [8, 12, 16, 20, 24] } as const;
    const tiers = Object.keys(PADDING) as (keyof typeof PADDING)[];
    const got = Object.fromEntries(tiers.map(tier => [tier, SIZES.map(size => pxOf(`surfacePadding.${size}.${tier}`))]));
    expect(got).toEqual(PADDING);
    expect(SIZES.map(size => typeOf(`surfacePadding.${size}.base`))).toEqual(SIZES.map(() => 'dimension'));
  });
});

describe('tokens.json: every motion and breakpoint token names its custom property', () => {
  it.each(['transition', 'breakpoint'])('%s.*', (group) => {
    const tokens = tokensOf(isObject(file[group]) ? file[group] as Group : {}, [group]);
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.map(t => ({ at: t.path.join('.'), css: cssOf(t.path.join('.')) })))
      .toEqual(tokens.map(t => ({ at: t.path.join('.'), css: `--${group}-${t.path[1]}` })));
  });
});
