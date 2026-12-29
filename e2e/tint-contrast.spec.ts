import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TintContrastFixtures'] });

// On the tint of its own appearance text needs 4.5:1; the text tokens are tuned for the page.

const MIN_CONTRAST = 4.5;
const SCHEMES = ['light', 'dark', 'raised'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

/** Keyed by the id without `tint-`: the text against its own (or its NavLink's) background, over the page. */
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

// The × tints by a rule of its own: a press goes past the hover, and the icon keeps 3:1.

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
