import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TintContrastFixtures'] });

// Text on a tint of its own appearance has to read as text (4.5:1), on a light page, a dark page
// and a dark Card (fixtures: TintContrastFixtures). The text tokens are tuned for the page, and
// three pairs fell short (U-11): tertiary text on the tertiary tint (4.35:1), an active NavLink on
// the pressed step of its appearance (success 4.2:1 light and 3.9:1 dark, secondary 4.4:1,
// tertiary 3.2:1), and tertiary Text inside an active NavLink (4.05:1 light, 3.9:1 dark).

const MIN_CONTRAST = 4.5;
const SCHEMES = ['light', 'dark', 'raised'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

/** Text contrast of every fixture, keyed by its id without the `tint-` prefix: the element's text
 *  against its own background (a Text inside a NavLink: the NavLink's), seen over the page. */
async function measure(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => {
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
    const measured: Record<string, number> = {};
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="tint-"]:not([data-testid^="tint-page-"], [data-testid="tint-contrast-section"])'))) {
      const id = el.dataset.testid!.replace('tint-', '');
      const scheme = id.split('-')[0];
      const pageColor = toRgba(getComputedStyle(document.querySelector(`[data-testid="tint-page-${scheme}"]`)!).backgroundColor);
      // muted Text inside a NavLink row sits on the NavLink's tint
      const surface = el.closest('.vane-nav-link') ?? el;
      const background = over(toRgba(getComputedStyle(surface).backgroundColor), pageColor);
      measured[id] = contrast(over(toRgba(getComputedStyle(el).color), background), background);
    }
    return measured;
  });
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="tint-page-raised"]');
});

for (const scheme of SCHEMES) {
  test(`text reads on its own tint on the ${scheme} surface`, async ({ page }) => {
    const measured = await measure(page);
    const ids = [
      ...['button', 'badge', 'chip'].map(kind => `${scheme}-${kind}-tertiary`),
      ...APPEARANCES.flatMap(a => [`${scheme}-navlink-active-${a}`, `${scheme}-navlink-selected-${a}`, `${scheme}-menuitem-current-${a}`]),
      `${scheme}-row-tertiary`,
      `${scheme}-row-secondary`,
    ];
    const tooFaint: string[] = [];
    for (const id of ids) {
      expect(measured[id], `${id} measured`).toBeDefined();
      if (measured[id] < MIN_CONTRAST) tooFaint.push(`${id}: ${measured[id].toFixed(2)}`);
    }
    expect(tooFaint).toEqual([]);
  });
}

test('the selected items really sit on a tint', async ({ page }) => {
  for (const id of ['navlink-active-success', 'navlink-selected-success', 'menuitem-current-success', 'navlink-row']) {
    const bg = await page.getByTestId(`tint-light-${id}`).evaluate(el => getComputedStyle(el).backgroundColor);
    expect([id, bg]).not.toEqual([id, 'rgba(0, 0, 0, 0)']);
  }
});
