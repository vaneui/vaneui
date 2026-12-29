import { spawnSync } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { createRequire } from 'module';
import { tmpdir } from 'os';
import { join } from 'path';
import { fileURLToPath } from 'url';
import postcss, { type AtRule, type Node as CssNode, type Rule } from 'postcss';
import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TokenExportFixtures'] });

// tokens.json, held against what the components paint (fixtures/system-fixtures.tsx,
// TokenExportFixtures). A design tool or a native app that draws from the file draws the type
// scale, control heights, corners, the disabled dimming and the border and focus ring widths the
// components show, at each breakpoint. The file is generated the way the build writes it
// (`scripts/generateDesignTokens.ts <out>`). The z-index tokens tokens.css declares are in the
// stylesheet too, so a page can read them, in both pipelines. So is every other custom property
// the file names, the neutral ramp first (the checks at the end): a token the file lists and the
// stylesheet drops gives an app that reads it no value at all.

const root = fileURLToPath(new URL('..', import.meta.url));
const tokensCss = readFileSync(join(root, 'src/components/css/tokens.css'), 'utf8').replace(/\r\n/g, '\n');

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Group = { [key: string]: Json };
const isObject = (v: Json | undefined): v is Group => typeof v === 'object' && v !== null && !Array.isArray(v);

let file: Group = {};
let tmp = '';
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'vane-token-export-'));
  const out = join(tmp, 'tokens.json');
  const run = spawnSync(process.execPath, [join(root, 'node_modules/tsx/dist/cli.mjs'), join(root, 'scripts/generateDesignTokens.ts'), out], { cwd: root, encoding: 'utf8' });
  expect(run.status, String(run.stderr).slice(0, 500)).toBe(0);
  file = JSON.parse(readFileSync(out, 'utf8'));
});
test.afterAll(() => { if (tmp) rmSync(tmp, { recursive: true, force: true }); });

/** The token at a dotted path, with aliases followed to the value. */
function value(at: string, seen: string[] = []): Json | undefined {
  let node: Json | undefined = file;
  for (const part of at.split('.')) node = isObject(node) ? node[part] : undefined;
  if (!isObject(node) || !('$value' in node)) return undefined;
  const v = node.$value;
  const ref = typeof v === 'string' ? v.match(/^\{([^{}]+)\}$/) : null;
  return ref && !seen.includes(ref[1]) ? value(ref[1], [...seen, ref[1]]) : v;
}
/** A dimension in px (a rem is 16px), NaN when the token is missing (so every check below fails on it). */
function px(v: Json | undefined): number {
  const r = typeof v === 'string' && /^\{.+\}$/.test(v) ? value(v.slice(1, -1)) : v;
  if (!isObject(r) || typeof r.value !== 'number') return NaN;
  return r.unit === 'rem' ? r.value * 16 : r.unit === 'px' ? r.value : NaN;
}
const resolvePart = (v: Json | undefined) => (typeof v === 'string' && /^\{.+\}$/.test(v) ? value(v.slice(1, -1)) : v);

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const TYPE = [
  { component: 'text', id: 'text' },
  { component: 'title', id: 'title' },
  { component: 'section-title', id: 'section-title' },
  { component: 'page-title', id: 'page-title' },
] as const;
/** The type scale's tiers and widths inside each, at its ends too: `base` from 1024px up, `tablet`
 *  768 to 1023px, `mobile` below 768px (the first was `desktop`, which read as 1280px and up). */
const BREAKPOINTS = [
  { name: 'base', width: 1280 },
  { name: 'base', width: 1024 },
  { name: 'tablet', width: 1023 },
  { name: 'tablet', width: 900 },
  { name: 'tablet', width: 768 },
  { name: 'mobile', width: 767 },
  { name: 'mobile', width: 375 },
] as const;

async function open(page: Page, testPage: string, width = 1280) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="tx-text-md"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
}

const firstFamily = (stack: string) => stack.split(',')[0].trim().replace(/^["']|["']$/g, '');

for (const bp of BREAKPOINTS) {
  test(`the type scale of tokens.json is what Text, Title, SectionTitle and PageTitle paint, ${bp.name} (${bp.width}px)`, async ({ page, testPage }) => {
    await open(page, testPage, bp.width);
    const problems: string[] = [];
    for (const { component, id } of TYPE) {
      for (const size of SIZES) {
        const at = `typography.${component}.${size}.${bp.name}`;
        const v = value(at);
        if (!isObject(v)) { problems.push(`${at} is missing`); continue; }
        const el = page.locator(`[data-testid="tx-${id}-${size}"]`);
        const painted = await el.evaluate(node => {
          const s = getComputedStyle(node);
          return { fontSize: parseFloat(s.fontSize), lineHeight: parseFloat(s.lineHeight), fontWeight: Number(s.fontWeight), letterSpacing: s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing), fontFamily: s.fontFamily };
        });
        const fontSize = px(v.fontSize);
        const lineHeight = Number(resolvePart(v.lineHeight)) * fontSize;
        const weight = Number(resolvePart(v.fontWeight));
        const spacing = px(v.letterSpacing);
        const family = resolvePart(v.fontFamily);
        const families = Array.isArray(family) ? family.map(String) : [String(family)];
        if (!(Math.abs(fontSize - painted.fontSize) <= 0.5)) problems.push(`${at} fontSize ${fontSize}px, painted ${painted.fontSize}px`);
        if (!(Math.abs(lineHeight - painted.lineHeight) <= 0.5)) problems.push(`${at} lineHeight ${lineHeight}px, painted ${painted.lineHeight}px`);
        if (weight !== painted.fontWeight) problems.push(`${at} fontWeight ${weight}, painted ${painted.fontWeight}`);
        if (!(Math.abs(spacing - painted.letterSpacing) <= 0.05)) problems.push(`${at} letterSpacing ${spacing}px, painted ${painted.letterSpacing}px`);
        if (firstFamily(families.join(',')) !== firstFamily(painted.fontFamily)) problems.push(`${at} fontFamily ${families[0]}, painted ${firstFamily(painted.fontFamily)}`);
      }
    }
    expect(problems).toEqual([]);
  });
}

test('controlHeight is the height of a Button at each size', async ({ page, testPage }) => {
  await open(page, testPage);
  const problems: string[] = [];
  for (const size of SIZES) {
    const h = await page.locator(`[data-testid="tx-button-${size}"]`).evaluate(el => el.getBoundingClientRect().height);
    const token = px(value(`controlHeight.${size}`));
    if (!(Math.abs(token - h) <= 0.5)) problems.push(`controlHeight.${size} ${token}px, a Button ${h}px`);
  }
  expect(problems).toEqual([]);
});

test('radius.surface is the corner of a rounded Card, radius.control of a rounded Button, at each size', async ({ page, testPage }) => {
  await open(page, testPage);
  const problems: string[] = [];
  for (const size of SIZES) {
    const card = parseFloat(await getStyle(page.locator(`[data-testid="tx-card-${size}"]`), 'border-top-left-radius'));
    const button = await page.locator(`[data-testid="tx-button-rounded-${size}"]`).evaluate(el =>
      Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius), el.getBoundingClientRect().height / 2));
    const [surface, control] = [px(value(`radius.surface.${size}`)), px(value(`radius.control.${size}`))];
    if (!(Math.abs(surface - card) <= 0.5)) problems.push(`radius.surface.${size} ${surface}px, a Card ${card}px`);
    if (!(Math.abs(control - button) <= 0.5)) problems.push(`radius.control.${size} ${control}px, a Button ${button}px`);
  }
  expect(problems).toEqual([]);
});

// surfacePadding: what a Card pads at each size, in the tier of the screen's width (base from 1024px
// up, tablet 768 to 1023px, mobile below 768px), the edges of each tier included
for (const bp of BREAKPOINTS) {
  test(`surfacePadding is the padding of a Card at each size, ${bp.name} (${bp.width}px)`, async ({ page, testPage }) => {
    await open(page, testPage, bp.width);
    const problems: string[] = [];
    for (const size of SIZES) {
      const at = `surfacePadding.${size}.${bp.name}`;
      const token = px(value(at));
      const painted = await page.locator(`[data-testid="tx-card-${size}"]`).evaluate(el => {
        const s = getComputedStyle(el);
        return { block: parseFloat(s.paddingTop), inline: parseFloat(s.paddingLeft) };
      });
      if (!(Math.abs(token - painted.block) <= 0.5) || !(Math.abs(token - painted.inline) <= 0.5)) {
        problems.push(`${at} ${token}px, a Card pads ${painted.block}px by ${painted.inline}px`);
      }
    }
    expect(problems).toEqual([]);
  });
}

test('containerWidth is the max-width of a Container at each size', async ({ page, testPage }) => {
  await open(page, testPage);
  const problems: string[] = [];
  for (const size of SIZES) {
    const max = parseFloat(await getStyle(page.locator(`[data-testid="tx-container-${size}"]`), 'max-width'));
    const token = px(value(`containerWidth.${size}`));
    if (!(Math.abs(token - max) <= 0.5)) problems.push(`containerWidth.${size} ${token}px, a Container ${max}px`);
  }
  expect(problems).toEqual([]);
});

test('opacity.disabled, borderWidth.default and focusRing.width are what the components paint', async ({ page, testPage }) => {
  await open(page, testPage);
  const disabled = Number(await getStyle(page.locator('[data-testid="tx-button-disabled"]'), 'opacity'));
  const border = parseFloat(await getStyle(page.locator('[data-testid="tx-card-md"]'), 'border-top-width'));
  // keyboard focus, so :focus-visible draws the ring
  let ring = NaN;
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const id = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    if (id === 'tx-button-focus') { ring = parseFloat(await getStyle(page.locator('[data-testid="tx-button-focus"]'), 'outline-width')); break; }
  }
  expect({
    disabled: value('opacity.disabled'),
    border: px(value('borderWidth.default')),
    ring: px(value('focusRing.width')),
  }).toEqual({ disabled, border, ring });
});

test('spacing.base is the --spacing the components multiply', async ({ page, testPage }) => {
  await open(page, testPage);
  const spacing = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.width = 'var(--spacing)';
    document.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  });
  expect(px(value('spacing.base'))).toBe(spacing);
});

test('every z-index tokens.css declares is in the stylesheet, with its value', async ({ page, testPage }) => {
  await open(page, testPage);
  // the names are read from tokens.css, never written out here: the Tailwind builds scan the
  // repository and declare a theme variable whose name they find in a file
  const declared = [...tokensCss.matchAll(/^\s*(--z-[a-z0-9-]+):\s*([^;]+);/gm)].map(m => ({ name: m[1], value: m[2].trim() }));
  expect(declared.length).toBeGreaterThan(0);
  const missing = await page.evaluate((declared) => declared
    .filter(d => getComputedStyle(document.documentElement).getPropertyValue(d.name).trim() !== d.value)
    .map(d => `${d.name}: ${JSON.stringify(getComputedStyle(document.documentElement).getPropertyValue(d.name).trim())}, declared ${d.value}`), declared);
  expect(missing).toEqual([]);
});

// ── every custom property tokens.json names, in the built stylesheets ─────────────────────────
// A Tailwind build declares a variable of @theme only when something reads it, so a token nothing in
// the library reads drops out of the built stylesheet while tokens.css and tokens.json still list
// it, and an app that writes `var(--that-token)` gets no value at all. The tuned steps of the
// neutral ramp were the case, as the z-index tokens were before them. The names below are read from
// tokens.css, Tailwind's theme and the generated file, never written out (see the z-index check).

const require = createRequire(import.meta.url);
const tailwindThemeCss = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');

/** The built stylesheet each project's page is made from: the prebuilt `@vaneui/ui/css`, and
 *  `@vaneui/ui/vars`, which the Tailwind pipeline's page compiles with its own Tailwind build next
 *  to `@vaneui/ui/tokens` (fixtures/tailwind-consumer.css). The webServer builds both before the
 *  tests run. */
const STYLESHEET: Record<string, string> = { prebuilt: 'dist/ui.css', tailwind: 'dist/vars.css' };
const stylesheetOf = (project: string) => {
  const file = STYLESHEET[project];
  test.skip(!file, 'the spec runs in the prebuilt and the Tailwind pipeline, one stylesheet each');
  return file;
};

/** Every custom property a block of CSS declares (`--name: value;` at the start of a line). */
const declaredNames = (css: string) => new Set([...css.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map(m => m[1]));
/** The custom properties of the @theme blocks of tokens.css, and those of the whole file. */
const themeNames = declaredNames([...tokensCss.matchAll(/^@theme[^{]*\{([\s\S]*?)\n\}/gm)].map(m => m[1]).join('\n'));
const tokensCssNames = declaredNames(tokensCss);
/** The page tokens: the names tokens.css gives Tailwind's utilities in `@theme default reference`. */
const pageTokenNames = [...declaredNames(tokensCss.match(/^@theme default reference\s*\{([\s\S]*?)\n\}/m)?.[1] ?? '')];
/** Tailwind's own theme, which `@import "tailwindcss"` declares in an app's build. */
const tailwindTheme = declaredNames(tailwindThemeCss);

/** Splits a selector list at its top-level commas. */
function selectorItems(list: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(' || list[i] === '[') depth++;
    if (list[i] === ')' || list[i] === ']') depth--;
    if (list[i] === ',' && depth === 0) { items.push(list.slice(start, i).trim()); start = i + 1; }
  }
  items.push(list.slice(start).trim());
  return items.filter(Boolean);
}
/** Whether a selector reaches the page's root or a data-theme region, where a page reads a token
 *  (`:root`, `:host`, `[data-theme=dark]`, `:where(:root, :host, [data-theme])`), and not only a
 *  component (`.vane-modal[data-size=md]` sets a width of its own, no token of the page). */
function onThePage(item: string): boolean {
  const wrapped = item.match(/^:(?:where|is)\((.*)\)$/);
  if (wrapped) return selectorItems(wrapped[1]).some(onThePage);
  return /^(?::root|:host|html|\[data-theme)/.test(item) && !/[\s>+~]/.test(item.replace(/\([^()]*\)/g, ''));
}

interface Built {
  /** The custom properties the stylesheet declares on the page (the root or a data-theme region). */
  declared: Set<string>;
  /** The custom properties a utility class of the stylesheet reads through var(). */
  readByUtilities: Set<string>;
}
const builtCache = new Map<string, Built>();
function built(file: string): Built {
  const cached = builtCache.get(file);
  if (cached) return cached;
  const result: Built = { declared: new Set(), readByUtilities: new Set() };
  postcss.parse(readFileSync(join(root, file), 'utf8')).walkDecls(decl => {
    const rule = decl.parent as CssNode | undefined;
    if (decl.prop.startsWith('--') && rule?.type === 'rule' && selectorItems((rule as Rule).selector).some(onThePage)) result.declared.add(decl.prop);
    let utilities = false;
    for (let p = decl.parent as CssNode | undefined; p && p.type !== 'root'; p = p.parent as CssNode | undefined) {
      if (p.type === 'atrule' && (p as AtRule).name === 'layer' && (p as AtRule).params === 'utilities') utilities = true;
    }
    if (utilities) for (const m of decl.value.matchAll(/var\((--[a-z0-9-]+)/g)) result.readByUtilities.add(m[1]);
  });
  builtCache.set(file, result);
  return result;
}

type SchemeName = 'light' | 'dark';
const ALIAS = /^\{[^{}]+\}$/;

/** The custom property a token of tokens.json stands for: the one its
 *  `$extensions["com.vaneui"].css` names, or the one its group's path stands for (the groups
 *  scripts/generateDesignTokens.ts lists: palette.neutral, the schemes' color and shadow,
 *  transition, breakpoint). */
function cssNameOf(path: string[], token: Group): string | undefined {
  const ext = isObject(token.$extensions) ? token.$extensions['com.vaneui'] : undefined;
  if (isObject(ext) && typeof ext.css === 'string') return ext.css;
  const [group, sub, key] = path;
  if (group === 'palette' && sub === 'neutral' && path.length === 3) return `--color-neutral-${key}`;
  if ((group === 'light' || group === 'dark') && (sub === 'color' || sub === 'shadow') && path.length === 3) return `--${sub}-${key}`;
  if ((group === 'transition' || group === 'breakpoint') && path.length === 2) return `--${group}-${sub}`;
  // the more-contrast tier: the same --color-* the scheme groups name, as they are under prefers-contrast: more
  if (group === 'moreContrast' && (sub === 'light' || sub === 'dark') && key === 'color' && path.length === 4) return `--color-${path[3]}`;
  return undefined;
}

/** The tokens of tokens.json that stand for no custom property, by group, and why. A token outside
 *  these groups names its custom property, or the first check below fails. */
const NO_PROPERTY: { group: string; reason: string }[] = [
  { group: 'typography.fontWeight', reason: "Tailwind's weight scale, as numbers: the file names no custom property for a weight, and a build declares one only where a class reads it" },
  ...['text', 'title', 'section-title', 'page-title'].map(scale => ({ group: `typography.${scale}`, reason: 'the type scale the component paints, worked out from rules.css and its defaults per size and screen width: no custom property holds it' })),
  { group: 'spacing', reason: 'a step of the spacing base (spacing.base, which names its custom property), named by its multiplier as the spacing utilities are: no custom property holds the step' },
  { group: 'radius.surface', reason: 'the corner a surface paints at each size, worked out from rules.css: no custom property holds it' },
  { group: 'radius.control', reason: 'the corner a control paints at each size, worked out from rules.css: no custom property holds it' },
  { group: 'surfacePadding', reason: 'the padding a Card or a Modal paints at each size and screen width, worked out from rules.css: no custom property holds it' },
  { group: 'controlHeight', reason: 'the height a control paints at each size, worked out from rules.css: no custom property holds it' },
  { group: 'borderWidth', reason: 'the width rules.css draws borders with, an internal unit of the components, not a token of tokens.css' },
  { group: 'focusRing', reason: 'the outline width and offset of the focus-visible classes: no custom property holds them' },
];

interface Named {
  /** The tokens of tokens.json that name the property. */
  paths: string[];
  /** The schemes those tokens sit in (none for a token outside the light and dark groups). */
  schemes: Set<SchemeName>;
  /** The schemes in which the file gives the token as an alias of another. */
  aliasIn: Set<SchemeName>;
}

/** Every custom property tokens.json names, with the page tokens of tokens.css, and the tokens of
 *  the file that name none. */
function namedProperties(): { named: Map<string, Named>; unnamed: string[] } {
  const named = new Map<string, Named>();
  const unnamed: string[] = [];
  const walk = (node: Json | undefined, path: string[]) => {
    if (!isObject(node)) return;
    if ('$value' in node) {
      const css = cssNameOf(path, node);
      if (!css) { unnamed.push(path.join('.')); return; }
      const entry = named.get(css) ?? { paths: [], schemes: new Set<SchemeName>(), aliasIn: new Set<SchemeName>() };
      entry.paths.push(path.join('.'));
      const scheme = path[0] === 'moreContrast' ? path[1] : path[0];
      if (scheme === 'light' || scheme === 'dark') {
        entry.schemes.add(scheme);
        if (typeof node.$value === 'string' && ALIAS.test(node.$value)) entry.aliasIn.add(scheme);
      }
      named.set(css, entry);
      return;
    }
    for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...path, key]);
  };
  walk(file, []);
  for (const name of pageTokenNames) if (!named.has(name)) named.set(name, { paths: [], schemes: new Set(), aliasIn: new Set() });
  return { named, unnamed };
}
const described = (name: string, entry: Named) => `${name}${entry.paths.length ? ` (${entry.paths.join(', ')})` : ' (a page token)'}`;

/** What `@vaneui/ui/vars` leaves to the Tailwind build it is made for (the docs' four lines:
 *  tailwindcss, @vaneui/ui/tokens, @vaneui/ui/vars and @source), and why. The Tailwind project's
 *  page is that build, and the check that every token holds a value on the page holds each of these
 *  to it. The tuned steps of the neutral ramp are none of these: nothing reads them, so no build
 *  keeps them unless vars.css declares them. */
const LEFT_TO_THE_BUILD: { is: (name: string, entry: Named) => boolean; reason: string }[] = [
  {
    is: name => tailwindTheme.has(name) && !tokensCssNames.has(name),
    reason: "Tailwind's own theme (a font stack, the spacing base): `@import \"tailwindcss\"` declares it, and an app's own @theme value of it has to win, which a copy in vars.css, unlayered after that theme, would override",
  },
  {
    is: (_name, entry) => entry.paths.some(p => p.startsWith('breakpoint.')),
    reason: "a breakpoint: @vaneui/ui/tokens registers it as a variant of the app's build, which declares it; a copy in vars.css would override an app's own value of it and part the variable from its variants",
  },
  {
    is: name => built(STYLESHEET.prebuilt).readByUtilities.has(name),
    reason: "read by a utility class of the components (one dist/ui.css holds), and vars.css holds no utilities: the app's build makes the class from its scan of the package and declares the token from @vaneui/ui/tokens with it",
  },
];

/** A color the light scheme leaves unset: tokens.css gives it in no @theme block and tokens.json as
 *  an alias of the color that stands in for it there (the raised surface, which takes the page color
 *  in the light scheme, so an override of the page color reaches it). The root holds no value for it. */
const unsetInLight = (name: string, entry: Named) => entry.aliasIn.has('light') && !themeNames.has(name);

/** The steps of the neutral ramp: as tokens.css declares them in its first @theme block, and as
 *  tokens.json lists them in palette.neutral. */
function rampSteps() {
  const theme = tokensCss.slice(tokensCss.indexOf('@theme {'), tokensCss.indexOf('\n}\n'));
  const css = [...theme.matchAll(/^\s*(--color-neutral-(\d+)):\s*([^;]+);/gm)].map(m => ({ name: m[1], step: m[2], css: m[3].trim() }));
  const palette = isObject(file.palette) && isObject(file.palette.neutral) ? file.palette.neutral : {};
  const json = Object.keys(palette).filter(k => !k.startsWith('$'));
  return { css, json };
}

/** A color of tokens.json (`{ colorSpace: "oklch", components, alpha }`) as CSS, or undefined. */
function jsonColorCss(v: Json | undefined): string | undefined {
  if (!isObject(v) || v.colorSpace !== 'oklch' || !Array.isArray(v.components)) return undefined;
  const [l, c, h] = v.components;
  return `oklch(${l} ${c} ${h}${typeof v.alpha === 'number' ? ` / ${v.alpha}` : ''})`;
}

/** Whether two computed colors are the same, to the rounding of tokens.json. */
function sameColor(a: string, b: string): boolean {
  const parse = (s: string) => s.match(/^oklch\(([-\d.e]+) ([-\d.e]+) ([-\d.e]+|none)(?: \/ ([\d.e]+))?\)$/)?.slice(1).map(x => (x === undefined ? 1 : x === 'none' ? 0 : Number(x)));
  const [x, y] = [parse(a), parse(b)];
  if (!x || !y) return a === b;
  const hue = Math.abs(x[2] - y[2]) % 360;
  return Math.abs(x[0] - y[0]) <= 0.0006 && Math.abs(x[1] - y[1]) <= 0.0006 && Math.abs(x[3] - y[3]) <= 0.002
    && (Math.max(x[1], y[1]) < 0.002 || Math.min(hue, 360 - hue) <= 0.6);
}

test('every token of tokens.json names its custom property, or is a value the components paint that no custom property holds', () => {
  const { unnamed } = namedProperties();
  const withoutReason = unnamed.filter(path => !NO_PROPERTY.some(({ group }) => path === group || path.startsWith(`${group}.`)));
  expect(withoutReason.map(path => `${path} names no custom property and is in no group NO_PROPERTY gives a reason for`)).toEqual([]);
});

test('the neutral ramp has the same steps in tokens.css and tokens.json, and each is declared in the built stylesheet', ({}, testInfo) => {
  const stylesheet = stylesheetOf(testInfo.project.name);
  const { css, json } = rampSteps();
  expect(css.length).toBeGreaterThanOrEqual(11);
  expect([...json].sort((a, b) => Number(a) - Number(b))).toEqual(css.map(s => s.step).sort((a, b) => Number(a) - Number(b)));
  const { declared } = built(stylesheet);
  expect(css.filter(s => !declared.has(s.name)).map(s => `${s.name} (palette.neutral.${s.step}) is not declared in ${stylesheet}`)).toEqual([]);
});

test('every step of the neutral ramp resolves on the page to the color tokens.css and tokens.json give it', async ({ page, testPage }) => {
  await open(page, testPage);
  const { css } = rampSteps();
  const palette = isObject(file.palette) && isObject(file.palette.neutral) ? file.palette.neutral : {};
  const steps = css.map(s => ({ ...s, json: jsonColorCss(isObject(palette[s.step]) ? (palette[s.step] as Group).$value : undefined) ?? '' }));
  // a probe in a wrapper of a color no step has, so a value that does not paint shows as that color
  const SENTINEL = 'rgb(1, 2, 3)';
  const painted = await page.evaluate(({ steps, sentinel }) => {
    const wrapper = document.createElement('div');
    wrapper.style.color = sentinel;
    const probe = document.createElement('div');
    wrapper.appendChild(probe);
    document.body.appendChild(wrapper);
    const paint = (value: string) => { probe.style.color = ''; probe.style.color = value; return getComputedStyle(probe).color; };
    const out = steps.map(s => ({
      name: s.name,
      value: getComputedStyle(document.documentElement).getPropertyValue(s.name).trim(),
      viaVar: paint(`var(${s.name})`),
      css: paint(s.css),
      json: s.json ? paint(s.json) : sentinel,
    }));
    wrapper.remove();
    return out;
  }, { steps, sentinel: SENTINEL });
  const problems = painted.flatMap(p => [
    ...(p.value ? [] : [`${p.name} holds no value on the page`]),
    ...(p.viaVar !== SENTINEL && sameColor(p.viaVar, p.css) ? [] : [`var(${p.name}) paints ${p.viaVar === SENTINEL ? 'nothing' : p.viaVar}, tokens.css gives ${p.css}`]),
    ...(p.json !== SENTINEL && sameColor(p.json, p.css) ? [] : [`tokens.json gives ${p.name} as ${p.json === SENTINEL ? 'no color' : p.json}, tokens.css as ${p.css}`]),
  ]);
  expect(problems).toEqual([]);
});

test('every custom property tokens.json names, and every page token, is declared in the built stylesheet', ({}, testInfo) => {
  const stylesheet = stylesheetOf(testInfo.project.name);
  const { named } = namedProperties();
  expect(named.size).toBeGreaterThan(100);
  const { declared } = built(stylesheet);
  const leftToTheBuild = stylesheet === STYLESHEET.tailwind ? LEFT_TO_THE_BUILD : [];
  const missing = [...named].filter(([name, entry]) => !declared.has(name) && !leftToTheBuild.some(l => l.is(name, entry)));
  expect(missing.map(([name, entry]) => `${described(name, entry)} is not declared in ${stylesheet}`)).toEqual([]);
});

test('every custom property tokens.json names, and every page token, holds a value on the page, in the light and the dark scheme', async ({ page, testPage }) => {
  await open(page, testPage);
  const { named } = namedProperties();
  const checks = [...named].flatMap(([name, entry]) => [
    ...(unsetInLight(name, entry) ? [] : [{ name, scheme: 'light' as const }]),
    ...(entry.schemes.has('dark') ? [{ name, scheme: 'dark' as const }] : []),
  ]);
  const empty = await page.evaluate(checks => {
    const dark = document.createElement('div');
    dark.setAttribute('data-theme', 'dark');
    document.body.appendChild(dark);
    const out = checks.filter(c => !getComputedStyle(c.scheme === 'dark' ? dark : document.documentElement).getPropertyValue(c.name).trim());
    dark.remove();
    return out;
  }, checks);
  expect(empty.map(c => `${described(c.name, named.get(c.name)!)} holds no value ${c.scheme === 'dark' ? 'in a data-theme="dark" region' : 'on the root'}`)).toEqual([]);
});

// ── every custom property tokens.json names holds a value of its token's type ─────────────────
// A pipeline that writes tokens.json back as CSS (a design tool's export, a native app's theme, a
// token build) writes each token under the custom property the file names for it, in the format
// of the token's `$type`: a color as a color, a dimension as a length, a number as a number. A
// variable the stylesheet holds in another format (RGB channels read inside `rgb()`, a length where
// the file says number) then takes a value its readers cannot use, and what is drawn from it
// breaks: a color written back where channels were read turns every shadow into `none`. So each
// variable holds, on the page, in each scheme (and under more contrast for that tier), a value of
// its token's type, or the token's `$description` shows how the variable is read: an expression
// that reads it (`fn(... var(<its name>) ...)`) and gives a value of the type. The browser decides
// what a value is, through a registered custom property of each type, after var() is substituted.
// The names are read from the generated file, never written out here (see the z-index check).

interface TypedCheck {
  /** The token's dotted path in tokens.json. */
  path: string;
  /** The custom property the token names. */
  css: string;
  /** The token's `$type`, its own or its group's. */
  type: string;
  /** The scheme the token describes (none for a token outside the schemes). */
  scheme: SchemeName | undefined;
  /** A token of the more-contrast tier, read under `prefers-contrast: more`. */
  moreContrast: boolean;
  /** The expressions the token's `$description` reads the variable with. */
  reads: string[];
}

/** The calls in a text that read a custom property (`rgb(var(--x) / var(--y))`), outermost first;
 *  a bare `var(--x)` reads it in its own format and is none of them. */
function readExpressions(text: string, css: string): string[] {
  const out: string[] = [];
  const reads = new RegExp(`var\\(\\s*${css.replace(/[-]/g, '\\-')}\\s*[,)]`);
  for (let i = 0; i < text.length; i++) {
    const m = /^[a-z][a-z-]*\(/i.exec(text.slice(i));
    if (!m || (i > 0 && /[a-z0-9-]/i.test(text[i - 1]))) continue;
    let depth = 0;
    let end = -1;
    for (let j = i + m[0].length - 1; j < text.length; j++) {
      if (text[j] === '(') depth++;
      else if (text[j] === ')' && --depth === 0) { end = j; break; }
    }
    if (end < 0) continue;
    const call = text.slice(i, end + 1);
    if (!/^var\(/i.test(call) && reads.test(call)) { out.push(call); i = end; }
  }
  return out;
}

/** Every token of tokens.json that names a custom property, with what the check needs of it. */
function typedChecks(): TypedCheck[] {
  const out: TypedCheck[] = [];
  const walk = (node: Json | undefined, path: string[], inherited: string | undefined) => {
    if (!isObject(node)) return;
    const type = typeof node.$type === 'string' ? node.$type : inherited;
    if ('$value' in node) {
      const css = cssNameOf(path, node);
      if (!css) return;
      const scheme = path.find((p): p is SchemeName => p === 'light' || p === 'dark');
      // a color the light scheme leaves unset: the file gives it as an alias of the color that
      // stands in for it there, and the root holds no value of it (see unsetInLight)
      if (scheme === 'light' && path[0] === 'light' && typeof node.$value === 'string' && ALIAS.test(node.$value) && !themeNames.has(css)) return;
      const description = typeof node.$description === 'string' ? node.$description : '';
      out.push({ path: path.join('.'), css, type: type ?? '(no $type)', scheme, moreContrast: path[0] === 'moreContrast', reads: readExpressions(description, css) });
      return;
    }
    for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...path, key], type);
  };
  walk(file, [], undefined);
  return out;
}

/** In the page: for each check, the value its custom property holds (with var() substituted) and
 *  whether that value, and each expression its description reads it with, is a value of its type. */
function probeTypes(checks: TypedCheck[]) {
  // a registered custom property of each type keeps its initial value (the sentinel) when what it
  // is given, after var() substitution, is not a value of its syntax
  const SYNTAX: Record<string, { syntax: string; sentinel: string }> = {
    color: { syntax: '<color>', sentinel: 'rgb(1, 2, 3)' },
    dimension: { syntax: '<length>', sentinel: '-12345px' },
    number: { syntax: '<number>', sentinel: '-12345' },
    duration: { syntax: '<time>', sentinel: '-12345s' },
  };
  for (const [type, { syntax, sentinel }] of Object.entries(SYNTAX)) {
    try { CSS.registerProperty({ name: `--vane-probe-${type}`, syntax, inherits: false, initialValue: sentinel }); } catch { /* registered by an earlier call */ }
  }
  const FAMILY = 'vane-probe-sentinel-family';
  const WEIGHT = '123';
  const holds = (probe: HTMLElement, type: string, expr: string): boolean | 'no probe' => {
    probe.removeAttribute('style');
    const s = probe.style;
    if (SYNTAX[type]) {
      s.setProperty(`--vane-probe-${type}`, expr);
      return getComputedStyle(probe).getPropertyValue(`--vane-probe-${type}`).trim() !== SYNTAX[type].sentinel;
    }
    switch (type) {
      // no registered syntax takes an easing, and the page turns transitions and animations off:
      // an unregistered custom property gives the value with var() substituted, which the
      // browser then reads as an easing function
      case 'cubicBezier': {
        s.setProperty('--vane-probe-raw', expr);
        const raw = getComputedStyle(probe).getPropertyValue('--vane-probe-raw').trim();
        return raw !== '' && !/var\(/.test(raw) && CSS.supports('transition-timing-function', raw);
      }
      // inherited: invalid after substitution, it takes the wrapper's sentinel
      case 'fontFamily':
        s.setProperty('font-family', expr);
        return !getComputedStyle(probe).fontFamily.includes(FAMILY);
      case 'fontWeight':
        s.setProperty('font-weight', expr);
        return getComputedStyle(probe).fontWeight !== WEIGHT;
      // invalid after substitution, it takes its initial value, none (a shadow token is never none)
      case 'shadow':
        s.setProperty('box-shadow', expr);
        return getComputedStyle(probe).boxShadow !== 'none';
      default:
        return 'no probe';
    }
  };
  const region = (scheme: string | undefined) => {
    const wrapper = document.createElement('div');
    if (scheme === 'dark') wrapper.setAttribute('data-theme', 'dark');
    wrapper.style.fontFamily = FAMILY;
    wrapper.style.fontWeight = WEIGHT;
    const probe = document.createElement('div');
    wrapper.appendChild(probe);
    // the light scheme is the root's own values; a data-theme="dark" region holds the dark ones
    (scheme === 'dark' ? document.body : document.documentElement).appendChild(wrapper);
    return { wrapper, probe };
  };
  const light = region(undefined);
  const dark = region('dark');
  const out = checks.map(c => {
    const { probe } = c.scheme === 'dark' ? dark : light;
    const value = getComputedStyle(probe).getPropertyValue(c.css).trim();
    return { ...c, value, holds: holds(probe, c.type, `var(${c.css})`), reads: c.reads.map(expr => ({ expr, holds: holds(probe, c.type, expr) })) };
  });
  light.wrapper.remove();
  dark.wrapper.remove();
  return out;
}

test('every custom property tokens.json names holds a value of its token\'s $type in each scheme, or the token\'s $description shows how it is read', async ({ page, testPage }) => {
  await open(page, testPage);
  const checks = typedChecks();
  expect(checks.length).toBeGreaterThan(100);
  const results = await page.evaluate(probeTypes, checks.filter(c => !c.moreContrast));
  // the more-contrast tier holds the colors prefers-contrast: more gives the same names
  await page.emulateMedia({ contrast: 'more' });
  results.push(...await page.evaluate(probeTypes, checks.filter(c => c.moreContrast)));
  await page.emulateMedia({ contrast: null });
  const where = (r: { scheme?: SchemeName; moreContrast: boolean }) =>
    `${r.scheme ? `the ${r.scheme} scheme` : 'the page'}${r.moreContrast ? ' under more contrast' : ''}`;
  const problems = results.flatMap(r => {
    // every type the file uses has a probe, so a token of a new type cannot pass unchecked
    if (r.holds === 'no probe') return [`${r.path} (${r.css}): this check has no probe for $type ${r.type}`];
    if (r.holds) return [];
    if (r.reads.some(read => read.holds === true)) return [];
    const reads = r.reads.length
      ? `its $description reads it as ${r.reads.map(read => read.expr).join(', ')}, which gives no ${r.type}`
      : 'its $description shows no expression that reads it as one';
    return [`${r.path} is a ${r.type} named ${r.css}, which holds ${JSON.stringify(r.value)} in ${where(r)}, no ${r.type}; ${reads}`];
  });
  expect(problems).toEqual([]);
});
