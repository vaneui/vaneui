import { spawnSync } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TokenExportFixtures'] });

// tokens.json, held against what the components paint (fixtures/system-fixtures.tsx,
// TokenExportFixtures). A design tool or a native app that draws from the file draws the type
// scale, control heights, corners, the disabled dimming and the border and focus ring widths the
// components show, at each breakpoint. The file is generated the way the build writes it
// (`scripts/generateDesignTokens.ts <out>`). The z-index tokens tokens.css declares are in the
// stylesheet too, so a page can read them, in both pipelines.

const root = fileURLToPath(new URL('..', import.meta.url));
const tokensCss = readFileSync(join(root, 'src/components/css/tokens.css'), 'utf8');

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
