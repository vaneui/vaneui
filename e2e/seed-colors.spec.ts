import { readFileSync } from 'fs';
import type { CDPSession } from '@playwright/test';
import { test, expect, getBg, getColor, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ColorAndFieldFixtures'] });

// Seed colours: one --seed-<appearance> color derives that appearance's palette in both schemes
// (fixtures: ColorAndFieldFixtures in e2e/fixtures/test-fixtures.tsx).

const APPEARANCES = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'] as const;
const SEEDED = ['accent', 'success', 'danger', 'warning', 'info'] as const;

/** The computed colours of every swatch without a seed: the appearance tokens as the stylesheet
 *  resolves them. Read again from collectPalette when a token changes on purpose: the light warning
 *  focus at amber-700 (3:1 on gray surfaces), on 2026-12-19 the text, hover and pressed steps
 *  that keep text at 4.5:1 (light status outline pressed: the hover tint mixed 6% toward the text),
 *  and on 2026-12-25 (1f9c88f6, the same in both pipelines) the entries the system review moved:
 *  the grays (steps of the neutral ramp), warning (an amber fill under dark text) and the success
 *  and danger fills (apart for a reader with a red-green deficiency). On 2026-12-26 the outline Alert
 *  went back to a tint, and alertBg and alertBorder alone moved with it: the tint of its appearance
 *  (the tertiary gray for a neutral one), half way to the raised surface in the dark scheme, and the
 *  border of its appearance, as the browser resolves those tokens. Every entry is compared but those
 *  MOVED_BY_SCALE names: 147 in the light scheme, 139 in the dark. */
const UNSEEDED = JSON.parse(readFileSync(new URL('./seed-colors.unseeded.json', import.meta.url), 'utf8'));

/** The entries the one scale for hover and pressed steps moves on purpose (every hover and pressed
 *  step, 0.045 / 0.08 OKLCH L in light and 0.08 / 0.14 in dark, and the dark field background, which
 *  becomes the page color): the snapshot holds them as they were, so they are left out of it here.
 *  e2e/b-hover.spec.ts holds the steps and e2e/b-sizes.spec.ts the field background; the seeded
 *  steps are checked below against their own rest color. */
const MOVED_BY_SCALE = (scheme: string, key: string) =>
  /(Hover|Active)$/.test(key) || (scheme === 'seed-dark' && key === 'checkboxBg');

function withoutMoved(palette: Record<string, Record<string, string>>, scheme: string) {
  return Object.fromEntries(Object.entries(palette).map(([part, reads]) => [
    part, Object.fromEntries(Object.entries(reads).filter(([key]) => !MOVED_BY_SCALE(scheme, key))),
  ]));
}

// Every DOM change on the fixture page costs a full style pass, so each helper reads in one go:
// it adds its probes, reads every value, then removes them.

/** Reads the colours of one SeedSwatches block. A probe child resolves the state colours the
 *  pointer and focus would show (hover, pressed, focus ring, ring). */
async function collectPalette(page: Page, id: string) {
  return page.evaluate(([id, apps]) => {
    const q = (t: string) => document.querySelector(`[data-testid="${t}"]`) as HTMLElement;
    const probes: HTMLElement[] = [];
    const probe = (el: Element, v: string) => {
      const s = document.createElement('span');
      s.style.backgroundColor = `var(${v})`;
      el.appendChild(s);
      probes.push(s);
      return () => getComputedStyle(s).backgroundColor;
    };
    const cs = (el: Element, p: string) => () => getComputedStyle(el).getPropertyValue(p);
    const plan: Record<string, Record<string, () => string>> = {};
    for (const a of apps) {
      const o = q(`${id}-${a}-outline`), f = q(`${id}-${a}-filled`), g = q(`${id}-${a}-ghost`);
      const b = q(`${id}-${a}-badge`), al = q(`${id}-${a}-alert`), cb = q(`${id}-${a}-checkbox`);
      plan[a] = {
        outlineColor: cs(o, 'color'), outlineBg: cs(o, 'background-color'), outlineBorder: cs(o, 'border-top-color'),
        outlineHover: probe(o, '--bg-hover-color'), outlineActive: probe(o, '--bg-active-color'),
        outlineFocus: probe(o, '--focus-color'), outlineRing: probe(o, '--ring-color'),
        filledColor: cs(f, 'color'), filledBg: cs(f, 'background-color'),
        filledHover: probe(f, '--bg-hover-color'), filledActive: probe(f, '--bg-active-color'), filledFocus: probe(f, '--focus-color'),
        ghostColor: cs(g, 'color'), ghostBg: cs(g, 'background-color'), ghostHover: probe(g, '--bg-hover-color'), ghostActive: probe(g, '--bg-active-color'),
        badgeColor: cs(b, 'color'), badgeBg: cs(b, 'background-color'), badgeBorder: cs(b, 'border-top-color'),
        alertColor: cs(al, 'color'), alertBg: cs(al, 'background-color'), alertBorder: cs(al, 'border-top-color'),
        checkboxBg: cs(cb, 'background-color'), checkboxBorder: cs(cb, 'border-top-color'),
      };
    }
    plan.direct = {
      invalidBorder: cs(q(`${id}-invalid`), 'border-top-color'),
      invalidRing: cs(q(`${id}-invalid`), 'box-shadow'),
      navlinkShadow: cs(q(`${id}-navlink`), 'box-shadow'),
    };
    const res: Record<string, Record<string, string>> = {};
    for (const [k, reads] of Object.entries(plan)) {
      res[k] = Object.fromEntries(Object.entries(reads).map(([name, read]) => [name, read()]));
    }
    probes.forEach(s => s.remove());
    return res;
  }, [id, APPEARANCES] as const);
}

/** The entries of two palettes whose colours differ. Numbers in a colour may differ by 1e-5:
 *  Chromium builds round the last digit of a computed oklab() value differently. One opaque colour
 *  written in two notations (a mix computes to oklab(), the token it equals to oklch() or rgb())
 *  is the same colour. */
function paletteDiff(actual: Record<string, unknown>, expected: Record<string, unknown>, path = ''): string[] {
  const out: string[] = [];
  for (const key of new Set([...Object.keys(actual), ...Object.keys(expected)])) {
    const a = actual[key], e = expected[key], at = path ? `${path}.${key}` : key;
    if (a && e && typeof a === 'object' && typeof e === 'object') {
      out.push(...paletteDiff(a as Record<string, unknown>, e as Record<string, unknown>, at));
    } else if (!sameColor(String(a), String(e))) {
      out.push(`${at}: ${String(a)} (expected ${String(e)})`);
    }
  }
  return out;
}

function sameColor(a: string, b: string): boolean {
  const num = /-?\d*\.?\d+(?:e-?\d+)?/gi;
  if (a.replace(num, '#') !== b.replace(num, '#')) {
    const opaque = /^(?:rgb|oklch|oklab|color)\([^()/]*\)$/;
    if (!opaque.test(a) || !opaque.test(b)) return false;
    const [x, y] = [linear(a), linear(b)];
    return x.every((v, i) => Math.abs(v - y[i]) <= 1e-4);
  }
  const an = a.match(num) ?? [], bn = b.match(num) ?? [];
  return an.every((n, i) => Math.abs(Number(n) - Number(bn[i])) <= 1e-5);
}

/** State colours of an element (hover, pressed, focus), each read through a probe child. */
async function stateColors(locator: Locator, variables: string[]): Promise<string[]> {
  return locator.evaluate((el, vars) => {
    const probes = vars.map(v => {
      const s = document.createElement('span');
      s.style.backgroundColor = `var(${v})`;
      el.appendChild(s);
      return s;
    });
    const out = probes.map(s => getComputedStyle(s).backgroundColor);
    probes.forEach(s => s.remove());
    return out;
  }, variables);
}

const stateColor = async (locator: Locator, variable: string) => (await stateColors(locator, [variable]))[0];

/** A computed colour (or the leading colour of a box-shadow) as linear sRGB. Reads the forms
 *  Chromium serializes: rgb(), color(srgb | srgb-linear), oklab() and oklch(). */
function linear(color: string): [number, number, number] {
  const m = color.match(/^(rgba?|oklch|oklab|color)\(([^)]*)\)/);
  if (!m) throw new Error(`not a colour: ${color}`);
  const fn = m[1];
  let parts = m[2].split('/')[0].trim().split(/[\s,]+/);
  let space = fn;
  if (fn === 'color') [space, ...parts] = parts;
  const n = parts.map(v => (v === 'none' ? 0 : Number(v)));
  const toLinear = (v: number) => (Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * Math.pow((Math.abs(v) + 0.055) / 1.055, 2.4));
  if (space === 'rgb' || space === 'rgba') return [n[0] / 255, n[1] / 255, n[2] / 255].map(toLinear) as [number, number, number];
  if (space === 'srgb') return n.slice(0, 3).map(toLinear) as [number, number, number];
  if (space === 'srgb-linear') return [n[0], n[1], n[2]];
  let [L, a, b] = n;
  if (space === 'oklch') [a, b] = [n[1] * Math.cos((n[2] * Math.PI) / 180), n[1] * Math.sin((n[2] * Math.PI) / 180)];
  else if (space !== 'oklab') throw new Error(`unknown colour space: ${color}`);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s,
  ];
}

/** A colour as [L, C, H] in OKLCH. */
function lch(color: string): [number, number, number] {
  const [r, g, b] = linear(color);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

/** WCAG contrast of two colours, painted into sRGB (out-of-gamut channels clip). */
function contrast(a: string, b: string): number {
  const y = (c: string) => {
    const [r, g, bl] = linear(c).map(v => Math.min(1, Math.max(0, v)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, z] = [y(a), y(b)].sort((p, q) => q - p);
  return (x + 0.05) / (z + 0.05);
}

const hueDistance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

const byId = (page: Page, id: string) => page.getByTestId(id);

/** Named colours resolved by the browser, so the checks can compare hues. */
const VIOLET = 'rgb(124, 58, 237)';
const TEAL = 'rgb(0, 128, 128)';
const ORANGE = 'rgb(234, 88, 12)';

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="seed-section"]');
  // a seed set after load would otherwise reach the Buttons through their colour transition
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
});

test.describe('without a seed', () => {
  test('every colour is the one the stylesheet gave before seeds, in both schemes', async ({ page }) => {
    // every entry of the snapshot but the hover and pressed steps (and the dark field background)
    const entries = (id: string) => Object.values(withoutMoved(UNSEEDED[id], id)).reduce((n, reads) => n + Object.keys(reads).length, 0);
    expect({ light: entries('seed-light'), dark: entries('seed-dark') }).toEqual({ light: 147, dark: 139 });
    for (const id of ['seed-light', 'seed-dark']) {
      expect(paletteDiff(withoutMoved(await collectPalette(page, id), id), withoutMoved(UNSEEDED[id], id))).toEqual([]);
    }
  });

  test('the palette reads the appearance tokens', async ({ page }) => {
    // the same check from the token side: a filled Button paints --color-bg-filled-*
    for (const appearance of SEEDED) {
      const button = byId(page, `seed-light-${appearance}-filled`);
      const [bg, text] = await stateColors(button, [`--color-bg-filled-${appearance}`, `--color-text-filled-${appearance}`]);
      expect(await getBg(button)).toBe(bg);
      expect(await getColor(button)).toBe(text);
    }
  });
});

test.describe('a seed on :root', () => {
  test.beforeEach(async ({ page }) => {
    await page.evaluate(() => document.documentElement.style.setProperty('--seed-accent', '#7c3aed'));
  });

  test('derives the light palette of its appearance from the seed', async ({ page }) => {
    const seed = lch(VIOLET);
    const filled = byId(page, 'seed-light-accent-filled');
    expect(await getBg(filled)).toBe(VIOLET);
    expect(await getColor(filled)).toBe('rgb(255, 255, 255)');

    const outline = byId(page, 'seed-light-accent-outline');
    const [textL, , textH] = lch(await getColor(outline));
    expect(textL).toBeCloseTo(0.5, 2);
    expect(hueDistance(textH, seed[2])).toBeLessThan(1);

    // the tint, on an outline Card and on an outline Alert alike
    const card = byId(page, 'seed-light-accent-tint');
    const [bgL, , bgH] = lch(await getBg(card));
    expect(bgL).toBeCloseTo(0.97, 2);
    expect(hueDistance(bgH, seed[2])).toBeLessThan(1);
    expect(lch(await getStyle(card, 'border-top-color'))[0]).toBeCloseTo(0.83, 2);
    const alert = byId(page, 'seed-light-accent-alert');
    const [alertL, , alertH] = lch(await getBg(alert));
    expect(alertL).toBeCloseTo(0.97, 2);
    expect(hueDistance(alertH, seed[2])).toBeLessThan(1);
    const [edgeL, , edgeH] = lch(await getStyle(alert, 'border-top-color'));
    expect(edgeL).toBeCloseTo(0.83, 2);
    expect(hueDistance(edgeH, seed[2])).toBeLessThan(1);
    // the light steps of the one scale: 0.045 darker hovered, 0.08 pressed (OKLCH L, +-0.006)
    const [hover, active] = await stateColors(card, ['--bg-hover-color', '--bg-active-color']);
    expect(Math.abs(lch(hover)[0] - (bgL - 0.045))).toBeLessThanOrEqual(0.006);
    expect(Math.abs(lch(active)[0] - (bgL - 0.08))).toBeLessThanOrEqual(0.006);
    // the seed is darker than 0.6, so the focus ring is the seed itself
    expect(lch(await stateColor(outline, '--focus-color'))[0]).toBeCloseTo(seed[0], 2);
  });

  test('derives the dark palette as well', async ({ page }) => {
    const outline = byId(page, 'seed-dark-accent-outline');
    const card = byId(page, 'seed-dark-accent-tint');
    const alert = byId(page, 'seed-dark-accent-alert');
    expect(await getBg(byId(page, 'seed-dark-accent-filled'))).toBe(VIOLET);
    expect(lch(await getColor(outline))[0]).toBeGreaterThanOrEqual(0.7795);
    const steps = (await stateColors(card, ['--bg-color', '--bg-hover-color', '--bg-active-color'])).map(c => lch(c)[0]);
    expect(steps[0]).toBeCloseTo(0.27, 2);
    // the dark steps of the one scale: 0.08 lighter hovered, 0.14 pressed (OKLCH L, +-0.006)
    expect(Math.abs(steps[1] - (steps[0] + 0.08))).toBeLessThanOrEqual(0.006);
    expect(Math.abs(steps[2] - (steps[0] + 0.14))).toBeLessThanOrEqual(0.006);
    // an outline Alert paints half way from that tint to the raised surface, in the hue of the seed,
    // with the border of the tint
    const raised = lch(await stateColor(card, '--color-bg-raised'))[0];
    const [alertL, , alertH] = lch(await getBg(alert));
    expect(alertL).toBeCloseTo((steps[0] + raised) / 2, 2);
    expect(hueDistance(alertH, lch(VIOLET)[2])).toBeLessThan(1);
    for (const surface of [card, alert]) expect(lch(await getStyle(surface, 'border-top-color'))[0]).toBeCloseTo(0.48, 2);
    expect(lch(await stateColor(outline, '--focus-color'))[0]).toBeGreaterThanOrEqual(0.7195);
  });

  test('leaves the other appearances on their tokens', async ({ page }) => {
    const palette = await collectPalette(page, 'seed-light');
    // the same swatches with the seed taken off again, hover and pressed included
    await page.evaluate(() => document.documentElement.style.removeProperty('--seed-accent'));
    const unseeded = await collectPalette(page, 'seed-light');
    const snapshot = withoutMoved(UNSEEDED['seed-light'], 'seed-light');
    for (const appearance of APPEARANCES.filter(a => a !== 'accent')) {
      expect(paletteDiff(palette[appearance], unseeded[appearance])).toEqual([]);
      expect(paletteDiff(withoutMoved({ [appearance]: palette[appearance] }, 'seed-light')[appearance], snapshot[appearance])).toEqual([]);
    }
  });
});

test.describe('a seed on a subtree', () => {
  test('applies inside it and not outside, in light and dark', async ({ page }) => {
    expect(await getBg(byId(page, 'seed-sub-light-accent-filled'))).toBe(VIOLET);
    expect(await getBg(byId(page, 'seed-sub-light-success-filled'))).toBe(TEAL);
    expect(await getBg(byId(page, 'seed-sub-dark-success-filled'))).toBe(TEAL);
    expect(await getBg(byId(page, 'seed-light-success-filled'))).toBe(UNSEEDED['seed-light'].success.filledBg);

    const teal = lch(TEAL);
    for (const id of ['seed-sub-light', 'seed-sub-dark']) {
      const [, , h] = lch(await getColor(byId(page, `${id}-success-outline`)));
      expect(hueDistance(h, teal[2])).toBeLessThan(1);
    }
    expect(lch(await getColor(byId(page, 'seed-sub-light-success-outline')))[0]).toBeLessThanOrEqual(0.5005);
    expect(lch(await getColor(byId(page, 'seed-sub-dark-success-outline')))[0]).toBeGreaterThanOrEqual(0.7795);
  });

  test('a seed set on the component itself applies to it', async ({ page }) => {
    expect(await getBg(byId(page, 'seed-self'))).toBe(TEAL);
  });

  test('the danger cue of an invalid field and the NavLink indicator follow their seeds', async ({ page }) => {
    const orange = lch(ORANGE);
    const violet = lch(VIOLET);
    for (const id of ['seed-sub-light', 'seed-sub-dark']) {
      const border = lch(await getStyle(byId(page, `${id}-invalid`), 'border-top-color'));
      expect(hueDistance(border[2], orange[2])).toBeLessThan(1);
      const mark = lch(await getStyle(byId(page, `${id}-navlink`), 'box-shadow'));
      expect(hueDistance(mark[2], violet[2])).toBeLessThan(1);
    }
    // the invalid cue is the danger appearance's own text colour
    expect(await getStyle(byId(page, 'seed-sub-light-invalid'), 'border-top-color'))
      .toBe(await getColor(byId(page, 'seed-sub-light-danger-outline')));
  });

  test('a dark tint stays above the raised Card it sits on, and its steps climb', async ({ page }) => {
    const card = lch(await getBg(byId(page, 'seed-sub-dark-card')))[0];
    const [rest, hover, active] = (await stateColors(byId(page, 'seed-sub-dark-card-tint'), ['--bg-color', '--bg-hover-color', '--bg-active-color'])).map(c => lch(c)[0]);
    expect(rest).toBeGreaterThan(card + 0.04);
    expect(hover).toBeGreaterThan(rest);
    expect(active).toBeGreaterThan(hover);
  });
});

/** Seeds that test the derivation at its edges: saturated, pale, dark, mid-gray, a named colour,
 *  one written in oklch, and one at the turn where contrast-color() picks dark text (#478417,
 *  luminance 0.17904, just under 0.17913: white text 4.584:1 on it, black 4.581:1). */
const SEEDS = ['#7c3aed', '#facc15', 'teal', '#3b82f6', '#ef4444', '#10b981', '#757575', '#777777', 'oklch(0.62 0.2 30)', '#0f172a', '#f8fafc', 'hotpink', '#478417'];

test.describe('filled text on a seed', () => {

  test('keeps 4.5:1 at rest, on hover and pressed, for every appearance', async ({ page }) => {
    const probe = byId(page, 'seed-probe');
    for (const seed of SEEDS) {
      const reads = await probe.evaluate((row, [seed, apps]) => {
        for (const a of apps) row.style.setProperty(`--seed-${a}`, seed);
        const buttons = apps.map(a => row.querySelector(`[data-testid="seed-probe-${a}"]`) as HTMLElement);
        const probes = buttons.map(b => ['--bg-hover-color', '--bg-active-color'].map(v => {
          const s = document.createElement('span');
          s.style.backgroundColor = `var(${v})`;
          b.appendChild(s);
          return s;
        }));
        const out = buttons.map((b, i) => ({
          text: getComputedStyle(b).color,
          bgs: [getComputedStyle(b).backgroundColor, ...probes[i].map(s => getComputedStyle(s).backgroundColor)],
        }));
        probes.flat().forEach(s => s.remove());
        return out;
      }, [seed, SEEDED] as const);
      reads.forEach(({ text, bgs }, i) => {
        ['rest', 'hover', 'pressed'].forEach((state, j) => {
          expect(contrast(text, bgs[j]), `${seed} ${SEEDED[i]} ${state}: ${text} on ${bgs[j]}`).toBeGreaterThanOrEqual(4.5);
        });
      });
    }
  });

  test('without contrast-color() the fallback picks the same text', async ({ page }) => {
    // the declaration contrast-color() replaces, read from the stylesheet and applied to a probe
    const fallback = await page.evaluate(() => {
      const find = (rules: CSSRuleList, inContrast: boolean): string | undefined => {
        for (const rule of Array.from(rules)) {
          const supports = rule instanceof CSSSupportsRule && rule.conditionText.includes('contrast-color');
          if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) {
            const found = find((rule as CSSGroupingRule).cssRules, inContrast || supports);
            if (found) return found;
          }
          if (!inContrast && rule instanceof CSSStyleRule) {
            const value = rule.style.getPropertyValue('--vane-seed-on');
            if (value) return value;
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) {
        const found = find(sheet.cssRules, false);
        if (found) return found;
      }
    });
    expect(fallback).toContain('srgb-linear');
    const reads = await page.evaluate(([seeds, fallback]) => {
      const spans = seeds.map(seed => {
        const native = document.createElement('span');
        native.style.color = `contrast-color(${seed})`;
        native.style.backgroundColor = seed;
        const own = document.createElement('span');
        own.style.setProperty('--vane-seed', seed);
        own.style.color = fallback;
        document.body.append(native, own);
        return [native, own];
      });
      const out = spans.map(([native, own]) => ({
        seed: getComputedStyle(native).backgroundColor,
        native: getComputedStyle(native).color,
        own: getComputedStyle(own).color,
      }));
      spans.flat().forEach(s => s.remove());
      return out;
    }, [SEEDS, fallback!] as const);
    reads.forEach(({ seed, native, own }, i) => {
      const light = (c: string) => lch(c)[0] > 0.5;
      expect(light(own), `${SEEDS[i]}: ${own} vs ${native}`).toBe(light(native));
      expect(contrast(own, seed), SEEDS[i]).toBeGreaterThanOrEqual(4.5);
    });
  });
});

test.describe('a seed on a page that also allows the dark scheme', () => {
  // A page with no data-theme stays light, also when it declares `color-scheme: light dark` and the
  // system is dark. The seeded colors followed the system there (the rest of the page did not):
  // seeded Buttons, Badges and tints turned dark inside a light page.
  test('keeps the light palette when the system is dark', async ({ page }) => {
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--seed-accent', '#7c3aed');
      document.documentElement.style.setProperty('--seed-danger', '#ea580c');
      document.documentElement.style.colorScheme = 'light dark';
    });
    await page.emulateMedia({ colorScheme: 'light' });
    const light = await collectPalette(page, 'seed-light');
    const lightCue = await getStyle(byId(page, 'seed-sub-light-invalid'), 'border-top-color');
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(paletteDiff(await collectPalette(page, 'seed-light'), light)).toEqual([]);
    expect(await getStyle(byId(page, 'seed-sub-light-invalid'), 'border-top-color')).toBe(lightCue);
  });
});


// ── seeded controls under the pointer and pressed ────────────────────────────────────────────────
// A seed derives the tints a control paints under the pointer and while pressed, and its text has
// to read on each (4.5:1, its icon 3:1), with the press a step beyond the hover (at least 1.06:1
// past it, further from rest in the same direction). The filled text above is checked at rest on
// tokens; here every control that tints (Button, IconButton, a linked Chip and Badge, NavLink and
// MenuItem at rest, current and selected, the Accordion row, ghost and filled fields) is read in each
// seeded appearance and variant, on the light page, a light Card, the dark page and a dark Card
// (SeedStepFixtures), with `:hover` and then `:hover` with `:active` forced on the control and the
// parts around it, as a real pointer sets them. What is read is what is painted: the text's colour
// over the backgrounds under it, composited. Measured before the fix (2026-12-19): `#7c3aed` and
// `hotpink` outline Buttons and linked Chips pressed at 4.31:1 in every status appearance, `teal`
// outline Buttons 3.86:1 pressed, ghost Buttons and NavLinks pressed 4.15 to 4.35:1. No known gap:
// the docs promise this for every appearance.

/** The least step between the hover and the pressed paint (as in catalogue.spec). */
const MIN_PRESS_STEP = 1.06;
const STEP_SURFACES = { light: 'the light page', card: 'a light Card', dark: 'the dark page', raised: 'a dark Card' } as const;

type StepText = { text: string; ink: number[]; under: number[]; icon: boolean };
type StepRead = { cell: string; paint: number[]; texts: StepText[] };

/** Runs in the page: per cell of a surface, the paint under its control (its background over those
 *  around it) and each text in the control (an icon-only control: its icon) with its colour, drawn
 *  at the opacity it has, and the paint under it. */
function readSteps(surface: string): StepRead[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const toRgba = (color: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const paintAt = (el: Element) => {
    const layers: number[][] = [];
    for (let at: Element | null = el; at; at = at.parentElement) {
      const bg = toRgba(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]).slice(0, 3).map(Math.round);
  };
  const inkAt = (el: Element) => {
    const ink = toRgba(getComputedStyle(el).color);
    for (let at: Element | null = el; at; at = at.parentElement) ink[3] *= parseFloat(getComputedStyle(at).opacity);
    const under = paintAt(el);
    return { ink: over(ink, under).slice(0, 3).map(Math.round), under };
  };
  const out: StepRead[] = [];
  for (const cell of Array.from(document.querySelectorAll(`[data-step-surface="${surface}"]`))) {
    const control = cell.querySelector('a[href], button, input:not([type=hidden]), select, textarea, summary');
    if (!control) continue;
    const texts: StepText[] = [];
    if (control.matches('input, textarea, select')) {
      const field = control as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      const value = field instanceof HTMLSelectElement ? field.selectedOptions[0]?.textContent ?? '' : field.value;
      texts.push({ text: value.slice(0, 24), ...inkAt(field), icon: false });
    } else {
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent?.trim() || !el || el.closest('svg, .vane-sr-only, .sr-only, [aria-hidden="true"]')) continue;
        texts.push({ text: t.textContent.trim().slice(0, 24), ...inkAt(el), icon: false });
      }
      const svg = control.querySelector('svg');
      if (!texts.length && svg) texts.push({ text: 'icon', ...inkAt(svg), icon: true });
    }
    out.push({ cell: cell.getAttribute('data-step-cell')!, paint: paintAt(control), texts });
  }
  return out;
}

const stepLuminance = ([r, g, b]: number[]) => {
  const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const stepRatio = (a: number[], b: number[]) => {
  const [hi, lo] = [stepLuminance(a), stepLuminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};
const rgbOf = (c: number[]) => `rgb(${c.join(', ')})`;

async function forceOn(cdp: CDPSession, nodeIds: number[], classes: string[]) {
  await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: classes })));
}

test.describe('seeded controls under the pointer and pressed', () => {
  test.use({ sections: ['ColorAndFieldFixtures', 'SeedStepFixtures'] });
  test.describe.configure({ timeout: 180_000 });

  for (const [surface, where] of Object.entries(STEP_SURFACES)) {
    test(`text reaches 4.5:1 at rest, hovered and pressed, and the press is a step beyond the hover, for every seed (${surface}: ${where})`, async ({ page }) => {
      await page.waitForSelector(`[data-step-surface="${surface}"]`);
      await page.addStyleTag({ content: '*, ::before, ::after { animation: none !important; }' });
      // the control and every part around it in its cell, as a real pointer over the control sets them
      await page.evaluate((surface) => {
        for (const cell of Array.from(document.querySelectorAll(`[data-step-surface="${surface}"]`))) {
          const control = cell.querySelector('a[href], button, input:not([type=hidden]), select, textarea, summary');
          for (let el: Element | null = control; el && el !== cell.parentElement; el = el.parentElement) el.setAttribute('data-step-point', '');
        }
      }, surface);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-step-point]' });

      const STATES = { rest: [], hover: ['hover'], pressed: ['hover', 'active'] } as const;
      const reads: Record<string, Record<string, StepRead[]>> = {};
      for (const [state, classes] of Object.entries(STATES)) {
        await forceOn(cdp, nodeIds, [...classes]);
        for (const seed of SEEDS) {
          await page.evaluate((seed) => {
            const section = document.querySelector('[data-testid="seed-step-section"]') as HTMLElement;
            for (const a of ['accent', 'success', 'danger', 'warning', 'info']) section.style.setProperty(`--seed-${a}`, seed);
          }, seed);
          (reads[seed] ??= {})[state] = await page.evaluate(readSteps, surface);
        }
      }
      await forceOn(cdp, nodeIds, []);
      await cdp.detach();

      const low: string[] = [];
      let cells = 0, stepped = 0;
      for (const seed of SEEDS) {
        const { rest, hover, pressed } = reads[seed];
        cells += rest.length;
        rest.forEach((at, i) => {
          const states = { rest: at, hover: hover[i], pressed: pressed[i] };
          const atRest = new Map(at.texts.map(t => [t.text, stepRatio(t.ink, t.under)]));
          for (const [state, read] of Object.entries(states)) {
            for (const t of read.texts) {
              const ratio = stepRatio(t.ink, t.under);
              // a text the pointer does not change is reported once, at rest
              if (state !== 'rest' && atRest.get(t.text) === ratio) continue;
              if (ratio < (t.icon ? 3 : 4.5)) low.push(`${seed} ${at.cell} (${state}) "${t.text}": ${ratio}:1, ${rgbOf(t.ink)} on ${rgbOf(t.under)}`);
            }
          }
          const [r, h, p] = [at.paint, hover[i].paint, pressed[i].paint];
          if (rgbOf(r) === rgbOf(h)) return;
          stepped++;
          const towards = Math.sign(stepLuminance(h) - stepLuminance(r));
          const sameWay = Math.sign(stepLuminance(p) - stepLuminance(h)) === towards;
          const step = stepRatio(h, p);
          if (sameWay && step >= MIN_PRESS_STEP) return;
          const what = rgbOf(p) === rgbOf(h) ? 'the hover paint' : rgbOf(p) === rgbOf(r) ? 'the rest paint' : sameWay ? `${step}:1 past the hover` : 'a step back towards rest';
          low.push(`${seed} ${at.cell} (press): rest ${rgbOf(r)}, hover ${rgbOf(h)}, pressed ${rgbOf(p)} (${what})`);
        });
      }
      // every control of every seed: 5 appearances x (3 variants x 10 kinds + 2 variants x 3 fields)
      expect(cells).toBe(SEEDS.length * 180);
      expect(stepped, 'controls that paint a hover step').toBeGreaterThan(SEEDS.length * 100);
      expect(low).toEqual([]);
    });
  }
});
