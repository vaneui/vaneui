import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['FilledTypographyFixtures'] });

// `filled` on a typography component (`<Text primary filled>`, `<Title danger filled>`) gave it the
// text color of a fill of that appearance and no fill under it: white or near-white text on the
// light page (1.0 to 1.14:1) and dark text on the dark page (1.0 to 1.32:1). Body text and labels
// reach 4.5:1 in every appearance and variant, so, in the light and the dark scheme, on the page and
// on a Card (fixtures/filled-typography-fixtures.tsx):
// - a filled Text, Title, SectionTitle, PageTitle or Blockquote paints its appearance's fill as its
//   own background (the fill a filled Card of that appearance paints), and its text reads on it;
// - a filled Label, List, ListItem or MenuLabel, which keep no surface, read on what they sit on;
// - typography that only takes its colors from a filled Card around it (no `filled` of its own,
//   straight in the Card and one Col deeper) still paints nothing and takes the Card's text color.

const SCHEMES = ['light', 'dark'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const MIN_TEXT = 4.5;

type Reading = {
  id: string;
  kind: string;
  /** the element's own background over what is under it, as rgb bytes, or null when it paints none */
  own: number[] | null;
  /** the lowest contrast of its text against what is drawn under it */
  text: number;
  /** its text color, as rgb bytes */
  ink: number[];
};

async function read(page: import('@playwright/test').Page, selector: string, attribute: string) {
  return page.evaluate(({ selector, attribute }) => {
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
    const over = (top: Rgba, under: Rgba): Rgba => [
      top[0] * top[3] + under[0] * (1 - top[3]),
      top[1] * top[3] + under[1] * (1 - top[3]),
      top[2] * top[3] + under[2] * (1 - top[3]),
      1,
    ];
    const luminance = (color: Rgba) => {
      const [r, g, b] = color.slice(0, 3).map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
    };
    /** what is painted under an element: the backgrounds of it and its ancestors, over white */
    const ground = (el: Element | null): Rgba => {
      const layers: Rgba[] = [];
      for (let node = el; node; node = node.parentElement) layers.push(toRgba(getComputedStyle(node).backgroundColor));
      return layers.reverse().reduce<Rgba>((under, top) => over(top, under), [255, 255, 255, 1]);
    };
    document.getAnimations().forEach((a) => a.finish());
    return Array.from(document.querySelectorAll<HTMLElement>(selector)).map((holder) => {
      const el = holder.firstElementChild as HTMLElement;
      const style = getComputedStyle(el);
      const bg = toRgba(style.backgroundColor);
      const own = bg[3] > 0 ? ground(el).slice(0, 3) : null;
      let text = Infinity;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const parent = t.parentElement;
        if (!t.textContent?.trim() || !parent || parent.getClientRects().length === 0) continue;
        text = Math.min(text, contrast(over(toRgba(getComputedStyle(parent).color), ground(parent)), ground(parent)));
      }
      return {
        id: holder.getAttribute(attribute)!,
        kind: holder.dataset.filledKind ?? 'inherit',
        own,
        text: text === Infinity ? 0 : text,
        ink: over(toRgba(style.color), ground(el)).slice(0, 3),
      };
    });
  }, { selector, attribute }) as Promise<Reading[]>;
}

const near = (a: number[], b: number[], tolerance = 3) => a.every((channel, i) => Math.abs(channel - b[i]) <= tolerance);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="filled-type-surface-dark-card"]');
});

for (const scheme of SCHEMES) {
  test(`filled typography paints its own fill and reads on it, on the page and a Card (${scheme})`, async ({ page }) => {
    const readings = await read(page, `[data-filled-type^="${scheme}-"]`, 'data-filled-type');
    // the fill of each appearance: what a filled Card of it paints (opaque)
    const cardFills = await page.evaluate((scheme) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const out: Record<string, number[]> = {};
      for (const card of Array.from(document.querySelectorAll<HTMLElement>(`[data-testid^="filled-type-ref-${scheme}-"]`))) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = getComputedStyle(card).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        out[card.dataset.testid!.replace(`filled-type-ref-${scheme}-`, '')] = Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
      }
      return out;
    }, scheme);
    expect(Object.keys(cardFills)).toHaveLength(APPEARANCES.length);
    // 2 surfaces x 8 appearances x (5 painted + 4 readable)
    expect(readings).toHaveLength(2 * 8 * 9);

    const problems = readings.flatMap((r) => {
      const appearance = r.id.split('-').pop()!;
      const out: string[] = [];
      if (r.kind === 'painted') {
        if (!r.own) out.push(`${r.id}: paints no fill of its own`);
        else if (!near(r.own, cardFills[appearance])) out.push(`${r.id}: paints rgb(${r.own.join(', ')}), the ${appearance} fill is rgb(${cardFills[appearance].join(', ')})`);
      }
      if (r.text < MIN_TEXT) out.push(`${r.id}: text ${r.text}:1`);
      return out;
    });
    expect(problems).toEqual([]);
  });

  test(`plain typography in a filled Card takes the Card's text color and paints nothing (${scheme})`, async ({ page }) => {
    const problems: string[] = [];
    let count = 0;
    for (const appearance of APPEARANCES) {
      const card = page.getByTestId(`filled-type-inherit-${scheme}-${appearance}`);
      const cardInk = await card.evaluate((el) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        ctx.fillStyle = getComputedStyle(el).color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
      });
      const readings = await read(page, `[data-testid="filled-type-inherit-${scheme}-${appearance}"] [data-inherit]`, 'data-inherit');
      count += readings.length;
      for (const r of readings) {
        if (r.own) problems.push(`${appearance} Card, ${r.id}: paints rgb(${r.own.join(', ')}) of its own`);
        if (!near(r.ink, cardInk)) problems.push(`${appearance} Card, ${r.id}: text rgb(${r.ink.join(', ')}), the Card's is rgb(${cardInk.join(', ')})`);
        if (r.text < MIN_TEXT) problems.push(`${appearance} Card, ${r.id}: text ${r.text}:1`);
      }
    }
    expect(count).toBe(8 * 5 * 2);
    expect(problems).toEqual([]);
  });
}
