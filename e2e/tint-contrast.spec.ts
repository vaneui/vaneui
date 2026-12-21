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

// ── the close button of a Modal ──────────────────────────────────────────────────────────────────
// The × of a Modal tints under the pointer (a rule of its own, since its `transparent` default
// leaves the theme's background off), and like every control that tints it paints a pressed step
// beyond the hover: at least 1.06:1 past it, further from rest. Its icon stays at 3:1 on all three.
// Measured 2026-12-19: rest transparent, hover and pressed oklch(0.945 0 0) on the light page, so a
// press showed nothing. The catalogue leaves the Modal out (floating), so it is read here, open, in
// the light and the dark scheme (ModalCloseFixtures), with `:hover` and then `:hover` and `:active`
// forced on it.

const MIN_PRESS_STEP = 1.06;

test.describe('the close button of a Modal', () => {
  test.use({ sections: ['TintContrastFixtures', 'ModalCloseFixtures'] });

  for (const scheme of ['light', 'dark'] as const) {
    test(`paints a pressed step beyond its hover, its icon at 3:1 on each (${scheme})`, async ({ page }) => {
      await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
      await page.getByTestId(`modal-close-open-${scheme}`).click();
      const close = page.getByTestId(`modal-close-${scheme}`);
      await expect(close).toBeVisible();
      const read = () => close.evaluate((el) => {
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
        const layers: number[][] = [];
        for (let at: Element | null = el; at; at = at.parentElement) {
          const bg = toRgba(getComputedStyle(at).backgroundColor);
          if (bg[3] > 0) layers.push(bg);
          if (bg[3] >= 1) break;
        }
        const paint = layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]);
        const icon = el.querySelector('svg') ?? el;
        const ink = toRgba(getComputedStyle(icon).color);
        return { paint: paint.slice(0, 3).map(Math.round), icon: over(ink, paint).slice(0, 3).map(Math.round) };
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-testid="modal-close-${scheme}"]` });
      const rest = await read();
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
      const hover = await read();
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover', 'active'] });
      const pressed = await read();
      await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      await cdp.detach();

      const lum = ([r, g, b]: number[]) => {
        const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      };
      const ratio = (a: number[], b: number[]) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      };
      const rgb = (c: number[]) => `rgb(${c.join(', ')})`;
      const states = { rest, hover, pressed };
      const icons = Object.fromEntries(Object.entries(states).map(([state, s]) => [state, ratio(s.icon, s.paint)]));
      for (const [state, r] of Object.entries(icons)) {
        expect(r, `the icon ${state}: ${rgb(states[state as keyof typeof states].icon)} on ${rgb(states[state as keyof typeof states].paint)}`).toBeGreaterThanOrEqual(3);
      }
      expect(rgb(hover.paint), 'a hover tint').not.toBe(rgb(rest.paint));
      const towards = Math.sign(lum(hover.paint) - lum(rest.paint));
      const paints = `rest ${rgb(rest.paint)}, hover ${rgb(hover.paint)}, pressed ${rgb(pressed.paint)}`;
      expect(Math.sign(lum(pressed.paint) - lum(hover.paint)), `the press goes on from the hover, away from rest: ${paints}`).toBe(towards);
      expect(ratio(hover.paint, pressed.paint), `the press is a step past the hover: ${paints}`).toBeGreaterThanOrEqual(MIN_PRESS_STEP);
    });
  }
});
