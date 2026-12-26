import { test, expect } from './base';
import { MARK_APPEARANCES, MARK_FILLS, MARK_SCHEMES, MARK_VARIANTS } from './fixtures/mark-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CaptionSurfaceFixtures'] });

// A Table's <caption> renders outside the table's box, on the page or the Card around it. A filled
// Table's caption took the fill's text color, so it sat on a surface it was not written for: 1.04:1
// for the default filled Table on the light page, 1.32:1 for the warning one on the dark page and
// 1.2:1 on a dark Card. The decision (system review, round 2): a filled Table's caption takes the
// text color of the surface it sits on, as a Text on that surface reads, whatever the Table's
// appearance: on the page, in a Card, in a filled Card around the table and in a fill inside a fill
// (fixtures/mark-fixtures.tsx, CaptionSurfaceFixtures). An outline or ghost Table keeps its caption
// as it was: in the color of a Text of the Table's appearance on the same surface (on a fill, the
// fill's text, as all typography there). Every caption reads 4.5:1 on its surface.

const SURFACES = MARK_SCHEMES.flatMap(scheme => [
  `${scheme}-page`, `${scheme}-card`, ...MARK_FILLS.map(f => `${scheme}-fill-${f}`), `${scheme}-refill-warning`, `${scheme}-refill-accent`,
]);
const MIN = 4.5;

type Read = { color: string; background: string; ratio: number };

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="caption-surface-dark-refill-accent"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
});

/** Every caption and reference Text: its color as sRGB bytes, its background, and the contrast of
 *  the color against what it sits on (the backgrounds of its ancestors but the table's own,
 *  composited: the caption box is outside the table's box). */
async function readCaptions(page: import('@playwright/test').Page): Promise<Record<string, Read>> {
  return page.evaluate(() => {
    type Rgba = [number, number, number, number];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const out: Record<string, { color: string; background: string; ratio: number }> = {};
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="caption-"]:not([data-testid^="caption-surface-"]):not(table)'))) {
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) if (n.tagName !== 'TABLE') chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const s = getComputedStyle(el);
      const color = over(toRgba(s.color), ground);
      out[el.dataset.testid!] = {
        color: color.slice(0, 3).map(Math.round).join(','),
        background: s.backgroundColor,
        ratio: Math.round(contrast(color, ground) * 100) / 100,
      };
    }
    return out;
  });
}

test('a filled Table\'s caption takes the text color of the surface it sits on, in every appearance', async ({ page }) => {
  const read = await readCaptions(page);
  const problems: string[] = [];
  for (const surface of SURFACES) {
    const text = read[`caption-${surface}-text-_`];
    expect(text, `the Text on ${surface}`).toBeDefined();
    for (const appearance of MARK_APPEARANCES) {
      const id = `caption-${surface}-filled-${appearance}`;
      const caption = read[id];
      if (!caption) { problems.push(`${id}: not drawn`); continue; }
      if (caption.color !== text.color) problems.push(`${id}: ${caption.color} (${caption.ratio}:1), a Text there is ${text.color} (${text.ratio}:1)`);
      if (toAlpha(caption.background) !== 0) problems.push(`${id}: paints ${caption.background}`);
    }
  }
  expect(problems).toEqual([]);
});

test('an outline or ghost Table keeps its caption: the color of a Text of its appearance on the same surface', async ({ page }) => {
  const read = await readCaptions(page);
  const problems: string[] = [];
  for (const surface of SURFACES) {
    for (const variant of MARK_VARIANTS.filter(v => v !== 'filled')) {
      for (const appearance of MARK_APPEARANCES) {
        const id = `caption-${surface}-${variant}-${appearance}`;
        const caption = read[id];
        const text = read[`caption-${surface}-text-${appearance}`];
        if (!caption || !text) { problems.push(`${id}: not drawn`); continue; }
        if (caption.color !== text.color) problems.push(`${id}: ${caption.color}, a ${appearance} Text there is ${text.color}`);
      }
    }
  }
  expect(problems).toEqual([]);
});

test('every caption reads 4.5:1 on the surface it sits on', async ({ page }) => {
  const read = await readCaptions(page);
  const low = SURFACES.flatMap(surface => MARK_VARIANTS.flatMap(variant => MARK_APPEARANCES.map(a => `caption-${surface}-${variant}-${a}`)))
    .filter(id => !read[id] || read[id].ratio < MIN)
    .map(id => `${id}: ${read[id]?.ratio ?? 'not drawn'}`);
  expect(low).toEqual([]);
});

function toAlpha(color: string) {
  if (color === 'transparent') return 0;
  const m = color.match(/\/\s*([\d.]+%?)\s*\)$/) ?? color.match(/^rgba\((?:[^,]+,){3}\s*([\d.]+)\s*\)$/);
  if (!m) return 1;
  return m[1].endsWith('%') ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
}
