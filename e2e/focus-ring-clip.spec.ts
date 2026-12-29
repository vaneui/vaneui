import { test, expect, withoutClipMargin, type Page } from './base';
import { decodePng, distance, pixel, type Box, type Image } from './pixels';

// A scroll box clips everything its content draws outside it, and a focus ring is drawn outside its
// control: an outline 2px wide 2px off the control, or a field's 3px halo. Here every control in
// the library's own scroll boxes (a Popup's, a Menu's, a Tooltip's, a ModalBody, a CardBody, an
// Accordion) gets keyboard focus, and its whole ring must lie inside every box that clips it. A
// popup's scroll box must also stay inside the popup, so scrolled content never shows past its
// surface. At desktop width and at 320px, where the padding steps down.

test.use({ sections: ['FocusRingClipFixtures'] });

const T = (id: string) => `[data-testid="${id}"]`;

type Cut = { control: string; ring: string; cut: number; by: string };

/** Focus every control in the box from the keyboard and return how far its ring is cut. */
async function ringCuts(page: Page, box: string): Promise<Cut[]> {
  // a key press first, so that focus from script shows its ring (:focus-visible) as Tab would
  await page.keyboard.press('Shift');
  return page.evaluate((selector) => {
    const root = document.querySelector(selector) as HTMLElement;
    const controls = Array.from(root.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])',
    )).filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0);
    const out: { control: string; ring: string; cut: number; by: string }[] = [];
    for (const el of controls) {
      el.focus();
      if (document.activeElement !== el) continue;
      const style = getComputedStyle(el);
      // how far the ring reaches past the control's border box
      let reach = 0;
      let ring = 'none';
      if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) {
        reach = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset || '0'));
        ring = `outline ${style.outlineWidth} at ${style.outlineOffset}`;
      }
      for (const shadow of style.boxShadow === 'none' ? [] : style.boxShadow.split(/,(?![^(]*\))/)) {
        if (/\binset\b/.test(shadow)) continue;
        const lengths = (shadow.replace(/[a-z-]+\([^)]*\)/g, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
        const [x = 0, y = 0, blur = 0, spread = 0] = lengths;
        const shadowReach = spread + blur / 2 + Math.max(Math.abs(x), Math.abs(y));
        if (shadowReach > reach || ring === 'none') { reach = Math.max(reach, shadowReach); ring = `halo ${spread}px`; }
      }
      if (!el.matches(':focus-visible') || ring === 'none') {
        out.push({ control: el.textContent?.trim() || el.getAttribute('aria-label') || el.tagName, ring: 'no visible ring', cut: 99, by: '' });
        continue;
      }
      const r = el.getBoundingClientRect();
      const ringBox = { l: r.left - reach, t: r.top - reach, r: r.right + reach, b: r.bottom + reach };
      let worst = 0;
      let by = '';
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        const clipsX = s.overflowX !== 'visible';
        const clipsY = s.overflowY !== 'visible';
        if (!clipsX && !clipsY) continue;
        const ar = a.getBoundingClientRect();
        const clip = {
          l: ar.left + a.clientLeft,
          t: ar.top + a.clientTop,
          r: ar.left + a.clientLeft + a.clientWidth,
          b: ar.top + a.clientTop + a.clientHeight,
        };
        const cut = Math.max(
          clipsX ? clip.l - ringBox.l : 0,
          clipsX ? ringBox.r - clip.r : 0,
          clipsY ? clip.t - ringBox.t : 0,
          clipsY ? ringBox.b - clip.b : 0,
        );
        if (cut > worst) { worst = cut; by = a.className.split(' ')[0] || a.tagName; }
      }
      out.push({ control: el.textContent?.trim().slice(0, 20) || el.getAttribute('aria-label') || el.tagName, ring, cut: Math.round(worst * 10) / 10, by });
    }
    return out;
  }, box);
}

/** How far a popup's scroll box reaches past the popup's padding edge (its surface), per side. */
async function scrollBoxPastSurface(page: Page, popup: string): Promise<number> {
  return page.locator(popup).evaluate((el) => {
    const scroll = el.querySelector(':scope > .vane-popup-scroll') as HTMLElement;
    const p = el.getBoundingClientRect();
    const s = scroll.getBoundingClientRect();
    const inner = { l: p.left + el.clientLeft, t: p.top + el.clientTop, r: p.left + el.clientLeft + el.clientWidth, b: p.top + el.clientTop + el.clientHeight };
    return Math.max(inner.l - s.left, inner.t - s.top, s.right - inner.r, s.bottom - inner.b, 0);
  });
}

async function openBy(page: Page, trigger: string, popup: string) {
  await page.locator(T(trigger)).scrollIntoViewIfNeeded();
  await page.locator(T(trigger)).click();
  await expect(page.locator(popup)).toBeVisible();
}

for (const width of [1280, 320]) {
  test.describe(`focus rings in scroll boxes at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test.beforeEach(async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(T('rc-trigger-md'));
    });

    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      test(`Popup ${size}: full-width controls at its edges keep their whole ring`, async ({ page }) => {
        await openBy(page, `rc-trigger-${size}`, T(`rc-popup-${size}`));
        const cuts = await ringCuts(page, T(`rc-popup-${size}`));
        expect(cuts.map((c) => c.control)).toEqual(['Profile', 'Display name', 'Sign out']);
        expect(cuts.filter((c) => c.cut > 0.5)).toEqual([]);
        expect(await scrollBoxPastSurface(page, T(`rc-popup-${size}`))).toBeLessThanOrEqual(0.5);
      });
    }

    test('Popup that scrolls: every control scrolled into view keeps its whole ring', async ({ page }) => {
      await openBy(page, 'rc-trigger-scroll', T('rc-popup-scroll'));
      const scrolls = await page.locator(`${T('rc-popup-scroll')} > .vane-popup-scroll`).evaluate((el) => el.scrollHeight > el.clientHeight);
      expect(scrolls).toBe(true);
      const cuts = await ringCuts(page, T('rc-popup-scroll'));
      expect(cuts).toHaveLength(14);
      expect(cuts.filter((c) => c.cut > 0.5)).toEqual([]);
      expect(await scrollBoxPastSurface(page, T('rc-popup-scroll'))).toBeLessThanOrEqual(0.5);
    });

    test('Tooltip: links at the start and the end of its text keep their whole ring', async ({ page }) => {
      await page.locator(T('rc-trigger-tooltip')).scrollIntoViewIfNeeded();
      await page.locator(T('rc-trigger-tooltip')).focus();
      await page.keyboard.press('Tab');
      await expect(page.locator(T('rc-popup-tooltip'))).toBeVisible();
      const cuts = await ringCuts(page, T('rc-popup-tooltip'));
      expect(cuts.map((c) => c.control)).toEqual(['Guides', 'the key guide']);
      expect(cuts.filter((c) => c.cut > 0.5)).toEqual([]);
      expect(await scrollBoxPastSurface(page, T('rc-popup-tooltip'))).toBeLessThanOrEqual(0.5);
    });

    for (const size of ['xs', 'lg']) {
      test(`Menu ${size}: every item keeps its whole ring`, async ({ page }) => {
        await openBy(page, `rc-trigger-menu-${size}`, '[role="menu"]');
        const cuts = await ringCuts(page, '[role="menu"]');
        expect(cuts).toHaveLength(3);
        expect(cuts.filter((c) => c.cut > 0.5)).toEqual([]);
      });
    }

    test('ModalBody, CardBody and Accordion: controls at their edges keep their whole ring', async ({ page }) => {
      for (const box of ['rc-card', 'rc-accordion']) {
        await page.locator(T(box)).scrollIntoViewIfNeeded();
        const cuts = await ringCuts(page, T(box));
        expect(cuts.length, box).toBeGreaterThan(1);
        expect(cuts.filter((c) => c.cut > 0.5), box).toEqual([]);
      }
      await page.locator(T('rc-trigger-modal')).scrollIntoViewIfNeeded();
      await page.locator(T('rc-trigger-modal')).click();
      await expect(page.locator(T('rc-modal'))).toBeVisible();
      const cuts = await ringCuts(page, T('rc-modal'));
      expect(cuts.map((c) => c.control)).toEqual(['Export data', 'Delete account', 'Close']);
      expect(cuts.filter((c) => c.cut > 0.5)).toEqual([]);
    });
  });
}

// ── The ring of a link that clamps or truncates its text ─────────────────────
//
// A Title or a Text with `href` renders an <a>, and so does a Link; with `lineClamp2` or `truncate`
// it clips its own text. A clip path clips the element's own outline too, so a clamp that hides its
// lower lines with one cut its focus ring down to the line above the text. What a keyboard user
// needs: Tab to the link and its ring shows on all four sides, on the path of an engine with
// overflow-clip-margin and on the path of one without it (WebKit), which `withoutClipMargin` takes
// in the engines that have it. The ring is found by the pixels that change when focus arrives, near
// each edge of the link's box (from 2px inside it to 6px outside, along the middle half of each
// side; the corners follow the radius), however it is drawn, so the check does not depend on the
// font or on the ring's technique. While it has focus the link still draws nothing of the text it
// hides: nothing changes farther out, below it or past its end.

type RingSides = { link: string; top: number; right: number; bottom: number; left: number; hidden: number };

/** Where a ring is looked for, in pixels from the edge of the box: negative inside it. */
const RING_BAND = { inside: 2, outside: 6 };

/** For each side of `box` (in the pictures' pixels), the share of the middle half of the side on
 *  which a pixel changes between the two pictures in the ring band; and how many pixels change
 *  past the band, below the box and past its inline end, to the edge of the pictures. */
function ringSides(before: Image, after: Image, box: Box) {
  const changed = (x: number, y: number) => distance(pixel(before, x, y), pixel(after, x, y)) > 32;
  const middle = (from: number, length: number) =>
    Array.from({ length: Math.max(1, Math.round(length / 2)) }, (_, i) => from + Math.round(length / 4) + i);
  // d = 1 is the first pixel outside the box, d = 0 the last one inside it
  const band = Array.from({ length: RING_BAND.inside + RING_BAND.outside }, (_, i) => i + 1 - RING_BAND.inside);
  const r = box.x + box.width - 1;
  const b = box.y + box.height - 1;
  const share = (lines: boolean[]) => Math.round((lines.filter(Boolean).length / lines.length) * 100) / 100;
  let hidden = 0;
  for (let y = b + RING_BAND.outside + 1; y < before.height; y++) for (let x = box.x; x <= r; x++) if (changed(x, y)) hidden++;
  for (let x = r + RING_BAND.outside + 1; x < before.width; x++) for (let y = box.y; y <= b; y++) if (changed(x, y)) hidden++;
  return {
    top: share(middle(box.x, box.width).map(x => band.some(d => changed(x, box.y - d)))),
    bottom: share(middle(box.x, box.width).map(x => band.some(d => changed(x, b + d)))),
    left: share(middle(box.y, box.height).map(y => band.some(d => changed(box.x - d, y)))),
    right: share(middle(box.y, box.height).map(y => band.some(d => changed(r + d, y)))),
    hidden,
  };
}

/** Tabs from the button before the links to each link in turn and reads its ring (see above). */
async function cutLinkRings(page: Page): Promise<RingSides[]> {
  const links = await page.locator('[data-cut-link]').evaluateAll(els => els.map(el => el.getAttribute('data-cut-link')!));
  expect(links).toHaveLength(6);
  await page.locator(T('rc-cut-links')).scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);

  // the fixtures do what they say: each is a link, a clamp holds more than two lines, a truncated
  // line is wider than its box, and the block keeps the rings on screen
  const view = page.viewportSize()!;
  const setup = await page.locator('[data-cut-link]').evaluateAll((els, view) => els.map((el) => {
    const name = el.getAttribute('data-cut-link')!;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = new Set(Array.from(range.getClientRects()).map(rect => Math.round(rect.top))).size;
    const r = el.getBoundingClientRect();
    const problems: string[] = [];
    if (el.tagName !== 'A' || !el.hasAttribute('href')) problems.push(`renders a <${el.tagName.toLowerCase()}>, not a link`);
    if (name.includes('lineClamp2') && lines <= 2) problems.push(`holds ${lines} lines, so nothing is clamped`);
    if (name.includes('truncate') && range.getBoundingClientRect().width <= r.width + 1) problems.push('fits its box, so nothing is truncated');
    if (r.left < 12 || r.right > view.width - 12 || r.top < 12 || r.bottom > view.height - 12) problems.push('is too near the edge of the screen');
    return problems.length ? `${name}: ${problems.join(', ')}` : '';
  }).filter(Boolean), view);
  expect(setup).toEqual([]);

  const out: RingSides[] = [];
  for (const link of links) {
    const target = page.locator(`[data-cut-link="${link}"]`);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const rect = (await target.boundingBox())!;
    const lh = await target.evaluate(el => parseFloat(getComputedStyle(el).lineHeight) || 24);
    // the box and 12px around it, and a line more below it, where the lines a clamp hides would show
    const clip = {
      x: Math.floor(rect.x) - 12,
      y: Math.floor(rect.y) - 12,
      width: Math.ceil(rect.x + rect.width) - Math.floor(rect.x) + 24,
      height: Math.ceil(rect.y + rect.height) - Math.floor(rect.y) + 24 + Math.ceil(lh),
    };
    const box = { x: Math.floor(rect.x) - clip.x, y: Math.floor(rect.y) - clip.y, width: Math.ceil(rect.x + rect.width) - Math.floor(rect.x), height: Math.ceil(rect.y + rect.height) - Math.floor(rect.y) };
    const before = decodePng(await page.screenshot({ clip, animations: 'disabled' }));

    // real keys: from the button before the links, Tab until the link has focus
    await page.locator(T('rc-cut-links-start')).focus();
    for (let i = 0; i < 8 && !(await target.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    expect(await target.evaluate(el => el === document.activeElement), `Tab reaches ${link}`).toBe(true);
    expect(await target.boundingBox(), `${link} keeps its place when it takes focus`).toEqual(rect);
    expect(await target.evaluate(el => el.matches(':focus-visible')), `${link} takes keyboard focus (:focus-visible)`).toBe(true);
    await target.evaluate(el => el.getAnimations().forEach(a => a.finish()));
    const after = decodePng(await page.screenshot({ clip, animations: 'disabled' }));
    out.push({ link, ...ringSides(before, after, box) });
  }
  return out;
}

/** The links whose ring does not show on every side, or that show what they hide while focused. */
function cutRings(rings: RingSides[]): string[] {
  return rings.flatMap(({ link, hidden, ...sides }) => [
    ...Object.entries(sides).filter(([, share]) => share < 0.75)
      .map(([side, share]) => `${link}: its ring shows on ${Math.round(share * 100)}% of its ${side} side`),
    ...(hidden > 0 ? [`${link}: ${hidden} pixels of the text it hides show below its ring or past its end while it has focus`] : []),
  ]);
}

for (const width of [1280, 320]) {
  test.describe(`the focus ring of a link that clamps or truncates its text at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test.beforeEach(async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(T('rc-cut-links-start'));
    });

    test('a clamped or truncated Title, Text and Link show their whole focus ring on Tab', async ({ page }) => {
      expect(cutRings(await cutLinkRings(page))).toEqual([]);
    });

    test('a clamped or truncated Title, Text and Link show their whole focus ring on Tab where the engine has no overflow-clip-margin', async ({ page }) => {
      test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
      expect(cutRings(await cutLinkRings(page))).toEqual([]);
    });
  });
}
