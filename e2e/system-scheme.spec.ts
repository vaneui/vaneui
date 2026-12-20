import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SystemSchemeFixtures'] });

// data-theme="system": a page or a region that follows the operating system's scheme, with no
// script. On <html> or on a wrapper it takes the dark scheme while the system prefers dark and the
// light one otherwise, and everything the dark and light schemes carry comes with it: the colors of
// every component, native controls (color-scheme), the seed colours, more contrast, print (light),
// a dark or light island inside it, and the Popups and Modals opened from it.
//
// Every check compares one group of components with another drawn the same way
// (fixtures/design-token-fixtures.tsx, SystemSchemeFixtures): the `system` group against the
// `ref-light` or `ref-dark` group, which carry data-theme="light" and "dark". A page without
// data-theme, and data-theme="light" or "dark", are left as they are.

type Scheme = 'light' | 'dark';

interface Painted { label: string; colors: number[][]; shape: string }

/** What every element of a probe set paints, in order, and the system colors native controls take.
 *  Colors are read as sRGB bytes, since builds serialize the same color differently (`rgb()`,
 *  `oklch()`, `lab()` after lightningcss). */
async function colorsOf(page: Page, set: string): Promise<Painted[]> {
  return page.evaluate((set) => {
    const root = document.querySelector(`[data-probe-set="${set}"]`)!;
    document.getAnimations().forEach(a => a.finish());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const bytes = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    const COLOR = /(?:rgba?|hsla?|lab|lch|oklab|oklch|color)\([^()]*\)/g;
    const read = (el: Element, label: string): { label: string; colors: number[][]; shape: string } => {
      const s = getComputedStyle(el);
      const placeholder = el.matches('input, textarea') ? getComputedStyle(el, '::placeholder').color : 'transparent';
      const shadowColors = s.boxShadow === 'none' ? [] : s.boxShadow.match(COLOR) ?? [];
      return {
        label,
        colors: [s.color, s.backgroundColor, s.borderTopColor, placeholder, ...shadowColors].map(bytes),
        shape: s.boxShadow.replace(COLOR, 'C'),
      };
    };
    const painted = [root, ...Array.from(root.querySelectorAll('*'))].map((el, i) =>
      read(el, `#${i} ${el.tagName.toLowerCase()}.${Array.from(el.classList).find(c => c.startsWith('vane-')) ?? ''}`));
    // the colors the browser gives native controls in this place
    const probe = document.createElement('div');
    root.appendChild(probe);
    const system = ['Canvas', 'CanvasText', 'Field', 'FieldText', 'ButtonFace', 'ButtonText'].map(c => {
      probe.style.backgroundColor = c;
      return { label: `system color ${c}`, colors: [bytes(getComputedStyle(probe).backgroundColor)], shape: '' };
    });
    probe.remove();
    return [...painted, ...system];
  }, set);
}

/** The elements of two probe sets that look different (a channel more than 1 apart), so a failure
 *  names the element and both colors. */
function differences(actual: Painted[], expected: Painted[]) {
  expect(actual.length).toBe(expected.length);
  const near = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
  return actual.flatMap((el, i) => {
    const ref = expected[i];
    const same = el.shape === ref.shape && el.colors.length === ref.colors.length && el.colors.every((c, j) => near(c, ref.colors[j]));
    return same ? [] : [`${el.label}: ${JSON.stringify(el.colors)} ${el.shape}\n   instead of ${JSON.stringify(ref.colors)} ${ref.shape}`];
  });
}

async function load(page: Page, testPage: string, opts: { os: Scheme; html?: string; seed?: string; contrast?: 'more' }) {
  await page.emulateMedia({ colorScheme: opts.os, ...(opts.contrast ? { contrast: opts.contrast } : {}) });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="system-scheme-section"]');
  await page.evaluate(({ html, seed }) => {
    if (html) document.documentElement.dataset.theme = html;
    if (seed) document.documentElement.style.setProperty('--seed-accent', seed);
    document.getAnimations().forEach(a => a.finish());
  }, { html: opts.html, seed: opts.seed });
}

for (const os of ['light', 'dark'] as const) {
  test.describe(`while the system prefers ${os}`, () => {
    test(`a data-theme="system" region paints like a data-theme="${os}" one`, async ({ page, testPage }) => {
      await load(page, testPage, { os });
      expect(differences(await colorsOf(page, 'system'), await colorsOf(page, `ref-${os}`))).toEqual([]);
    });

    test(`<html data-theme="system"> paints the page like <html data-theme="${os}">`, async ({ page, testPage }) => {
      await load(page, testPage, { os, html: os });
      const reference = await colorsOf(page, 'page');
      await load(page, testPage, { os, html: 'system' });
      expect(differences(await colorsOf(page, 'page'), reference)).toEqual([]);
    });

    test('seed colours set on :root reach a system region as they reach the scheme it follows', async ({ page, testPage }) => {
      await load(page, testPage, { os });
      const unseeded = await colorsOf(page, `ref-${os}`);
      await load(page, testPage, { os, seed: '#7c3aed' });
      const reference = await colorsOf(page, `ref-${os}`);
      // the seed reached the reference (the accent buttons and the checked box are violet)
      expect(reference).not.toEqual(unseeded);
      expect(differences(await colorsOf(page, 'system'), reference)).toEqual([]);
    });

    test('a system region follows prefers-contrast: more like the scheme it follows', async ({ page, testPage }) => {
      await load(page, testPage, { os, contrast: 'more' });
      expect(differences(await colorsOf(page, 'system'), await colorsOf(page, `ref-${os}`))).toEqual([]);
    });

    test('a dark or a light island inside a system region keeps its own scheme', async ({ page, testPage }) => {
      await load(page, testPage, { os });
      expect(differences(await colorsOf(page, 'system-dark'), await colorsOf(page, 'ref-dark'))).toEqual([]);
      expect(differences(await colorsOf(page, 'system-light'), await colorsOf(page, 'ref-light'))).toEqual([]);
    });

    test('a system region in a dark page follows the system, not the page', async ({ page, testPage }) => {
      await load(page, testPage, { os, html: 'dark' });
      expect(differences(await colorsOf(page, 'system'), await colorsOf(page, `ref-${os}`))).toEqual([]);
    });

    test('a Popup and a Modal opened from a system region open in the system scheme', async ({ page, testPage }) => {
      await load(page, testPage, { os });
      // the surface and the text color, as sRGB bytes (a Modal draws no border, so its edge is left out)
      const look = (surface: string, text: string) => page.evaluate(({ surface, text }) => {
        document.getAnimations().forEach(a => a.finish());
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        const bytes = (color: string) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = 'rgba(0, 0, 0, 0)';
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          return Array.from(ctx.getImageData(0, 0, 1, 1).data).join(',');
        };
        const s = getComputedStyle(document.querySelector(`[data-testid="${surface}"]`)!);
        const t = getComputedStyle(document.querySelector(`[data-testid="${text}"]`)!);
        return { bg: bytes(s.backgroundColor), text: bytes(t.color) };
      }, { surface, text });
      const reference = await look(`sys-ref-${os}-card`, `sys-ref-${os}-text`);

      await page.locator('[data-testid="sys-popup-trigger"]').click();
      await expect(page.locator('[data-testid="sys-popup"]')).toBeVisible();
      expect(await look('sys-popup', 'sys-popup-text'), 'the Popup').toEqual(reference);
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-testid="sys-popup"]')).toHaveCount(0);

      await page.locator('[data-testid="sys-modal-trigger"]').click();
      await expect(page.locator('[data-testid="sys-modal"]')).toBeVisible();
      expect(await look('sys-modal', 'sys-modal-text'), 'the Modal').toEqual(reference);
    });

    test('a page without data-theme, and data-theme="light" and "dark", do not follow the system', async ({ page, testPage }) => {
      const other: Scheme = os === 'light' ? 'dark' : 'light';
      await load(page, testPage, { os });
      const here = { page: await colorsOf(page, 'page'), light: await colorsOf(page, 'ref-light'), dark: await colorsOf(page, 'ref-dark') };
      await load(page, testPage, { os: other });
      expect(differences(await colorsOf(page, 'page'), here.page)).toEqual([]);
      expect(differences(await colorsOf(page, 'ref-light'), here.light)).toEqual([]);
      expect(differences(await colorsOf(page, 'ref-dark'), here.dark)).toEqual([]);
    });
  });
}

test('a system region prints in the light scheme', async ({ page, testPage }) => {
  // emulateMedia before goto: a color read after the switch could be a step of a transition
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="system-scheme-section"]');
  expect(differences(await colorsOf(page, 'system'), await colorsOf(page, 'ref-light'))).toEqual([]);
});
