import { test, expect, type Page } from './base';
import { contrast, distance, hue, luminance, over, type Deficiency, type Rgba } from './color-vision';
import { STATUS, SYSTEM_REGIONS } from './fixtures/system-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SystemColorFixtures'] });

// The colors of the system, read the way a reader tells them apart (fixtures/system-fixtures.tsx):
//
// - Warning and danger are two messages. A filled warning is an amber or yellow fill under dark
//   text, at least twice as light as a filled danger, so the two differ by lightness, which every
//   reader sees, not by hue alone, which a reader with a red-green deficiency does not. Its tint,
//   text and border lean the same way, away from danger's red.
// - The five filled status colors (accent, success, danger, warning, info) stay apart under
//   protanopia and deuteranopia (color-vision.ts: Machado 2009, OKLab distance times 100): every
//   pair of success, danger and warning by 10 at least, every pair of the five by 8.
// - Secondary and tertiary text are two levels, 1.25:1 apart at least, and each keeps 4.5:1 where
//   it is painted (the page, a Card, its own tint, a linked Card under the pointer and pressed).
//   Primary and secondary text are two levels too, 1.25:1 apart at least (system review, round 2:
//   under more contrast in the dark scheme the secondary text was neutral-200, 1.21:1 from the
//   primary, and read as primary).
// - No text under 11px: the smallest Code, Kbd and Mark included.
//
// Each check runs in a light and a dark data-theme region, with and without prefers-contrast: more.

type Region = typeof SYSTEM_REGIONS[number];
const MODES = [
  { label: '', contrast: 'no-preference' },
  { label: ' under prefers-contrast: more', contrast: 'more' },
] as const;
type Mode = typeof MODES[number];

async function openPage(page: Page, testPage: string, mode: Mode) {
  await page.emulateMedia({ contrast: mode.contrast });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="sys-light-page"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
}

/** What an element paints: its text color and the background under it (its own and its ancestors',
 *  composited the way the browser paints them), as sRGB bytes. */
async function readPaint(page: Page, testId: string): Promise<{ fg: Rgba; bg: Rgba }> {
  const { fg, bg } = await page.locator(`[data-testid="${testId}"]`).evaluate((el) => {
    el.getAnimations({ subtree: true }).forEach(a => a.finish());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const layers: string[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) layers.unshift(getComputedStyle(n).backgroundColor);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    for (const layer of layers) { ctx.fillStyle = 'rgba(0, 0, 0, 0)'; ctx.fillStyle = layer; ctx.fillRect(0, 0, 1, 1); }
    const bg = Array.from(ctx.getImageData(0, 0, 1, 1).data);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = getComputedStyle(el).color;
    ctx.fillRect(0, 0, 1, 1);
    return { fg: Array.from(ctx.getImageData(0, 0, 1, 1).data), bg };
  });
  return { fg: over(fg, bg), bg };
}

/** A token's color as the region resolves it, as sRGB bytes (a probe painted with it). */
async function readToken(page: Page, region: Region, token: string): Promise<Rgba> {
  return page.locator(`[data-testid="sys-${region}-page"]`).evaluate((host, token) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${token})`;
    host.appendChild(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = getComputedStyle(host).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  }, token);
}

const lumRatio = (a: Rgba, b: Rgba) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const round = (v: number) => Math.round(v * 100) / 100;
/** Signed hue difference a - b, in -180..180 degrees. */
const hueDelta = (a: number, b: number) => ((a - b + 540) % 360) - 180;

for (const mode of MODES) {
  for (const region of SYSTEM_REGIONS) {
    const where = `in the ${region} scheme${mode.label}`;

    test.describe(`warning reads apart from danger ${where}`, () => {
      test.beforeEach(async ({ page, testPage }) => openPage(page, testPage, mode));

      test('a filled warning is an amber or yellow fill under dark text', async ({ page }) => {
        const { fg, bg } = await readPaint(page, `sys-${region}-filled-badge-warning`);
        const h = hue(bg);
        expect({ hue: h === null ? null : Math.round(h), amberOrYellow: h !== null && h >= 60 && h <= 110 }).toMatchObject({ amberOrYellow: true });
        expect({ darkText: luminance(fg) < luminance(bg), ratio: round(contrast(fg, bg)) }).toMatchObject({ darkText: true });
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
      });

      test('a filled warning is at least twice as light as a filled danger', async ({ page }) => {
        const warning = (await readPaint(page, `sys-${region}-filled-badge-warning`)).bg;
        const danger = (await readPaint(page, `sys-${region}-filled-badge-danger`)).bg;
        expect(luminance(warning)).toBeGreaterThan(luminance(danger));
        expect(round(lumRatio(warning, danger))).toBeGreaterThanOrEqual(2);
      });

      test("the warning fill, text, tint and border lean toward yellow from danger's, by 25 degrees of hue at least", async ({ page }) => {
        const parts = ['--color-bg-filled-', '--color-text-', '--color-bg-', '--color-border-'];
        const problems: string[] = [];
        for (const part of parts) {
          const w = hue(await readToken(page, region, `${part}warning`));
          const d = hue(await readToken(page, region, `${part}danger`));
          if (w === null || d === null) { problems.push(`${part}warning or ${part}danger is a gray`); continue; }
          const delta = hueDelta(w, d);
          if (delta < 25) problems.push(`${part}warning is ${Math.round(delta)} degrees from ${part}danger (warning ${Math.round(w)}, danger ${Math.round(d)})`);
        }
        expect(problems).toEqual([]);
      });

      test('the filled status colors stay apart for a reader with protanopia or deuteranopia', async ({ page }) => {
        const fills = Object.fromEntries(await Promise.all(STATUS.map(async a => [a, (await readPaint(page, `sys-${region}-filled-badge-${a}`)).bg] as const)));
        const problems: string[] = [];
        for (const deficiency of ['deutan', 'protan'] as Deficiency[]) {
          for (let i = 0; i < STATUS.length; i++) {
            for (let j = i + 1; j < STATUS.length; j++) {
              const [a, b] = [STATUS[i], STATUS[j]];
              const min = ['success', 'danger', 'warning'].includes(a) && ['success', 'danger', 'warning'].includes(b) ? 10 : 8;
              const d = distance(fills[a], fills[b], deficiency);
              if (d < min) problems.push(`${a} and ${b} under ${deficiency}: ${round(d)}, wanted ${min}`);
            }
          }
        }
        expect(problems).toEqual([]);
      });

      test('a filled status Button keeps its text at 4.5:1 at rest, under the pointer and pressed', async ({ page }) => {
        const problems: string[] = [];
        for (const a of STATUS) {
          const id = `sys-${region}-filled-button-${a}`;
          const button = page.locator(`[data-testid="${id}"]`);
          const rest = await readPaint(page, id);
          await button.hover();
          const hover = await readPaint(page, id);
          await page.mouse.down();
          const pressed = await readPaint(page, id);
          await page.mouse.up();
          await page.mouse.move(0, 0);
          for (const [state, p] of [['at rest', rest], ['hovered', hover], ['pressed', pressed]] as const) {
            const r = contrast(p.fg, p.bg);
            if (r < 4.5) problems.push(`${a} ${state}: ${round(r)}:1`);
          }
        }
        expect(problems).toEqual([]);
      });

      if (mode.contrast === 'no-preference') {
        test('--seed-warning still sets the filled warning and its text keeps 4.5:1', async ({ page }) => {
          const seed = '#0e7490';
          await page.locator(`[data-testid="sys-${region}"]`).evaluate((el, seed) => (el as HTMLElement).style.setProperty('--seed-warning', seed), seed);
          const { fg, bg } = await readPaint(page, `sys-${region}-filled-badge-warning`);
          expect(bg.slice(0, 3).map((v, i) => Math.abs(v - [0x0e, 0x74, 0x90][i])).every(v => v <= 2)).toBe(true);
          expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
        });
      }
    });

    test.describe(`primary, secondary and tertiary text are three levels ${where}`, () => {
      test.beforeEach(async ({ page, testPage }) => openPage(page, testPage, mode));

      for (const [surface, sec, ter] of [
        ['on the page', 'ink-secondary', 'ink-tertiary'],
        ['on a Card', 'card-ink-secondary', 'card-ink-tertiary'],
      ] as const) {
        test(`${surface}: 1.25:1 apart, secondary the stronger, each at 4.5:1`, async ({ page }) => {
          const s = await readPaint(page, `sys-${region}-${sec}`);
          const t = await readPaint(page, `sys-${region}-${ter}`);
          expect({ secondary: round(contrast(s.fg, s.bg)) >= 4.5, tertiary: round(contrast(t.fg, t.bg)) >= 4.5 })
            .toEqual({ secondary: true, tertiary: true });
          expect(contrast(s.fg, s.bg)).toBeGreaterThan(contrast(t.fg, t.bg));
          expect(round(lumRatio(s.fg, t.fg))).toBeGreaterThanOrEqual(1.25);
        });
      }

      for (const [surface, pri, sec] of [
        ['on the page', 'ink-primary', 'ink-secondary'],
        ['on a Card', 'card-ink-primary', 'card-ink-secondary'],
      ] as const) {
        test(`${surface}: primary and secondary 1.25:1 apart, primary the stronger`, async ({ page }) => {
          const p = await readPaint(page, `sys-${region}-${pri}`);
          const s = await readPaint(page, `sys-${region}-${sec}`);
          expect(contrast(p.fg, p.bg)).toBeGreaterThan(contrast(s.fg, s.bg));
          expect(round(lumRatio(p.fg, s.fg))).toBeGreaterThanOrEqual(1.25);
        });
      }

      test('each keeps 4.5:1 on its own tint, and on a linked Card under the pointer and pressed', async ({ page }) => {
        const problems: string[] = [];
        for (const level of ['secondary', 'tertiary'] as const) {
          const own = await readPaint(page, `sys-${region}-tint-${level}-text`);
          if (contrast(own.fg, own.bg) < 4.5) problems.push(`${level} on its tint: ${round(contrast(own.fg, own.bg))}:1`);
          const link = page.locator(`[data-testid="sys-${region}-link-${level}"]`);
          await link.hover();
          const hover = await readPaint(page, `sys-${region}-link-${level}-text`);
          await page.mouse.down();
          const pressed = await readPaint(page, `sys-${region}-link-${level}-text`);
          await page.mouse.up();
          await page.mouse.move(0, 0);
          for (const [state, p] of [['hovered', hover], ['pressed', pressed]] as const) {
            if (contrast(p.fg, p.bg) < 4.5) problems.push(`${level} on a linked Card ${state}: ${round(contrast(p.fg, p.bg))}:1`);
          }
        }
        expect(problems).toEqual([]);
      });
    });

    if (mode.contrast === 'no-preference') {
      test(`the smallest Code, Kbd and Mark are 11px at least ${where}`, async ({ page, testPage }) => {
        await openPage(page, testPage, mode);
        const sizes = await page.locator(`[data-testid="sys-${region}-small"]`).evaluate(el =>
          Object.fromEntries(Array.from(el.children).map(c => [c.getAttribute("data-testid"), parseFloat(getComputedStyle(c).fontSize)])) as Record<string, number>);
        expect(Object.entries(sizes).filter(([, px]) => px < 11)).toEqual([]);
      });
    }
  }
}
