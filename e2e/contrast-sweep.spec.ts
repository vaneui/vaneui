import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ContrastFixtures'] });

// Contrast sweep. Contrast was checked one combination at a time, each spec added inside the fix
// for the pair that had just failed (filled fills, checked toggles, placeholders, tints), while the
// axe contrast rule stayed off for the whole page. Here axe checks every text node of every
// component that shows text, in every appearance and variant, on the light page, the dark page, a
// dark Card (the raised surface) and inside a filled Card of each appearance
// (fixtures/contrast-fixtures.tsx), against the WCAG text minimum of 4.5:1.

const SCHEMES = ['light', 'dark', 'raised'] as const;

type ContrastData = { contrastRatio?: number; fgColor?: string; bgColor?: string };

for (const scheme of SCHEMES) {
  test(`text reaches 4.5:1 on the ${scheme} surface`, async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(`[data-testid="contrast-${scheme}"]`);
    const results = await new AxeBuilder({ page })
      .include(`[data-testid="contrast-${scheme}"]`)
      .withRules(['color-contrast'])
      .analyze();
    const failures = results.violations.flatMap(v => v.nodes.map((n) => {
      const data = (n.any[0]?.data ?? {}) as ContrastData;
      return `${data.contrastRatio}:1 ${data.fgColor} on ${data.bgColor}: ${n.html.slice(0, 120)}`;
    }));
    expect(failures).toEqual([]);
    // the sweep only means something while axe can read the colors
    const checked = results.passes.reduce((sum, rule) => sum + rule.nodes.length, 0);
    expect(checked).toBeGreaterThan(250);
  });
}

// WCAG 1.4.11 asks 3:1 for the edge that shows where a control is. A field on a surface of its
// own color is shown by its ring alone. The checked-toggle spec covers Checkbox, Radio and Switch.
const MIN_EDGE_CONTRAST = 3;

// The field ring of the default look (1.10.0) is a light gray hairline, under 3:1 on every
// surface. Pinned at the measured values, so it cannot get fainter unnoticed, until the
// maintainer decides on the ring.
const KNOWN_LOW_FIELD_EDGE: Record<string, number> = {
  'light-input': 1.38, 'light-textarea': 1.38, 'light-select': 1.38,
  'dark-input': 1.57, 'dark-textarea': 1.57, 'dark-select': 1.57,
  'raised-input': 1.42, 'raised-textarea': 1.42, 'raised-select': 1.42,
};

test('field edges stand out from the surface', async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="contrast-raised"]');
  const measured = await page.evaluate((schemes) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const luminance = (color: Rgba) => {
      const [r, g, b] = color.slice(0, 3).map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (lighter + 0.05) / (darker + 0.05);
    };
    /** The edge color: the border when it has a width, else the inset ring (box-shadow). */
    const edgeOf = (el: Element) => {
      const s = getComputedStyle(el);
      if (parseFloat(s.borderTopWidth) > 0) return toRgba(s.borderTopColor);
      const shadows = s.boxShadow.match(/(?:oklch|oklab|rgba?|color|lab|lch)\([^)]*\)[^,]*inset/g) ?? [];
      const ring = shadows.map(sh => toRgba(sh.match(/^[a-z]+\([^)]*\)/)![0])).find(c => c[3] > 0);
      return ring ?? null;
    };
    const out: Record<string, number | null> = {};
    for (const scheme of schemes) {
      const root = document.querySelector(`[data-testid="contrast-${scheme}"]`)!;
      const fields = {
        input: root.querySelector('input.vane-input:not([aria-invalid])'),
        textarea: root.querySelector('textarea'),
        select: root.querySelector('select'),
      };
      for (const [kind, el] of Object.entries(fields)) {
        if (!el) { out[`${scheme}-${kind}`] = null; continue; }
        const surfaceEl = el.closest('.vane-card, .vane-section')!;
        const surface = toRgba(getComputedStyle(surfaceEl).backgroundColor);
        const edge = edgeOf(el);
        out[`${scheme}-${kind}`] = edge ? Math.round(contrast(over(edge, surface), surface) * 100) / 100 : null;
      }
    }
    return out;
  }, SCHEMES as unknown as string[]);

  const tooFaint: string[] = [];
  for (const [id, value] of Object.entries(measured)) {
    expect(value, `${id} has an edge`).not.toBeNull();
    const minimum = KNOWN_LOW_FIELD_EDGE[id] ?? MIN_EDGE_CONTRAST;
    if (value! < minimum - 0.05) tooFaint.push(`${id}: ${value}`);
  }
  expect(tooFaint).toEqual([]);
});
