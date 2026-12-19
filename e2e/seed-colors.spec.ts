import { readFileSync } from 'fs';
import { test, expect, getBg, getColor, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ColorAndFieldFixtures'] });

// Seed colours: one --seed-<appearance> color derives that appearance's palette in both schemes
// (fixtures: ColorAndFieldFixtures in e2e/fixtures/test-fixtures.tsx).

const APPEARANCES = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'] as const;
const SEEDED = ['accent', 'success', 'danger', 'warning', 'info'] as const;

/** The computed colours of every swatch without a seed: the appearance tokens as the stylesheet
 *  resolves them. Read again from collectPalette when a token changes on purpose: the light warning
 *  focus at amber-700 (3:1 on gray surfaces), and on 2026-12-19 the text, hover and pressed steps
 *  that keep text at 4.5:1 (light status outline pressed: the hover tint mixed 6% toward the text). */
const UNSEEDED = JSON.parse(readFileSync(new URL('./seed-colors.unseeded.json', import.meta.url), 'utf8'));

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
 *  Chromium builds round the last digit of a computed oklab() value differently. */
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
  if (a.replace(num, '#') !== b.replace(num, '#')) return false;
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
    for (const id of ['seed-light', 'seed-dark']) {
      expect(paletteDiff(await collectPalette(page, id), UNSEEDED[id])).toEqual([]);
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

    // an outline Alert is a neutral strip since 1.10, so the tint is read off an outline Card
    const alert = byId(page, 'seed-light-accent-tint');
    const [bgL, , bgH] = lch(await getBg(alert));
    expect(bgL).toBeCloseTo(0.97, 2);
    expect(hueDistance(bgH, seed[2])).toBeLessThan(1);
    expect(lch(await getStyle(alert, 'border-top-color'))[0]).toBeCloseTo(0.83, 2);
    const [hover, active] = await stateColors(alert, ['--bg-hover-color', '--bg-active-color']);
    expect(lch(hover)[0]).toBeCloseTo(0.93, 2);
    expect(lch(active)[0]).toBeCloseTo(0.89, 2);
    // the seed is darker than 0.6, so the focus ring is the seed itself
    expect(lch(await stateColor(outline, '--focus-color'))[0]).toBeCloseTo(seed[0], 2);
  });

  test('derives the dark palette as well', async ({ page }) => {
    const outline = byId(page, 'seed-dark-accent-outline');
    const alert = byId(page, 'seed-dark-accent-tint');
    expect(await getBg(byId(page, 'seed-dark-accent-filled'))).toBe(VIOLET);
    expect(lch(await getColor(outline))[0]).toBeGreaterThanOrEqual(0.7795);
    const steps = (await stateColors(alert, ['--bg-color', '--bg-hover-color', '--bg-active-color'])).map(c => lch(c)[0]);
    expect(steps[0]).toBeCloseTo(0.27, 2);
    expect(steps[1]).toBeCloseTo(0.33, 2);
    expect(steps[2]).toBeCloseTo(0.39, 2);
    expect(lch(await getStyle(alert, 'border-top-color'))[0]).toBeCloseTo(0.48, 2);
    expect(lch(await stateColor(outline, '--focus-color'))[0]).toBeGreaterThanOrEqual(0.7195);
  });

  test('leaves the other appearances on their tokens', async ({ page }) => {
    const palette = await collectPalette(page, 'seed-light');
    for (const appearance of APPEARANCES.filter(a => a !== 'accent')) {
      expect(paletteDiff(palette[appearance], UNSEEDED['seed-light'][appearance])).toEqual([]);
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

test.describe('filled text on a seed', () => {
  const SEEDS = ['#7c3aed', '#facc15', 'teal', '#3b82f6', '#ef4444', '#10b981', '#757575', '#777777', 'oklch(0.62 0.2 30)', '#0f172a', '#f8fafc', 'hotpink'];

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
