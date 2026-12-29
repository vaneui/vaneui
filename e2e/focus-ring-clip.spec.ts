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
    // ringCuts focuses each control from script after a key press, which shows :focus-visible in
    // Chromium only; Firefox matches it only when the focus itself comes from a key
    test.skip(({ browserName }) => browserName !== 'chromium', 'focus from script does not match :focus-visible outside Chromium');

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
// it clips its own text. A clip path clips the element's own outline too, and the outline of a link
// inside it, so a clamp that hides its lower lines with one cut its focus ring down to the line
// above the text. What a keyboard user needs: Tab to the link and its ring shows on all four sides,
// on the path of an engine with overflow-clip-margin and on the path of one without it (WebKit),
// which `withoutClipMargin` takes in the engines that have it. The ring is found by the pixels that
// change when focus arrives, near each edge of the link's box (from 2px inside it to 6px outside,
// along the middle half of each side; the corners follow the radius), however it is drawn, so the
// check does not depend on the font or on the ring's technique. While the link has focus the clamp
// (the link itself, or the clamped Text around it, `data-cut-box`) still shows nothing of the lines
// it hides: with the ring turned off (outline and box shadow), so that only text can change, no
// pixel changes outside the clamp's box, from its very edge. And a clamp that takes focus itself
// (a Title, Text or Link with `lineClamp2`, a filled one too) draws its ring clear of its own text:
// a ring drawn inside the box crosses the marks above the first line and the descenders of the last
// one, and on a filled clamp it sits on the clamp's own fill, where it barely shows. So no pixel
// inside the clamp's box (1px in from its edge, which antialiasing may touch) changes when it takes
// focus.

type RingSides = { link: string; top: number; right: number; bottom: number; left: number; hidden: number; crossed?: number };

/** Where a ring is looked for, in pixels from the edge of the box: negative inside it. */
const RING_BAND = { inside: 2, outside: 6 };

const changedAt = (before: Image, after: Image) => (x: number, y: number) =>
  distance(pixel(before, x, y), pixel(after, x, y)) > 32;

/** For each side of `box` (in the pictures' pixels), the share of the middle half of the side on
 *  which a pixel changes between the two pictures in the ring band. */
function ringSides(before: Image, after: Image, box: Box) {
  const changed = changedAt(before, after);
  const middle = (from: number, length: number) =>
    Array.from({ length: Math.max(1, Math.round(length / 2)) }, (_, i) => from + Math.round(length / 4) + i);
  // d = 1 is the first pixel outside the box, d = 0 the last one inside it
  const band = Array.from({ length: RING_BAND.inside + RING_BAND.outside }, (_, i) => i + 1 - RING_BAND.inside);
  const r = box.x + box.width - 1;
  const b = box.y + box.height - 1;
  const share = (lines: boolean[]) => Math.round((lines.filter(Boolean).length / lines.length) * 100) / 100;
  return {
    top: share(middle(box.x, box.width).map(x => band.some(d => changed(x, box.y - d)))),
    bottom: share(middle(box.x, box.width).map(x => band.some(d => changed(x, b + d)))),
    left: share(middle(box.y, box.height).map(y => band.some(d => changed(box.x - d, y)))),
    right: share(middle(box.y, box.height).map(y => band.some(d => changed(r + d, y)))),
  };
}

/** How many pixels change between the two pictures outside `box`: from its edge to the edge of the pictures. */
function changedOutside(before: Image, after: Image, box: Box): number {
  const changed = changedAt(before, after);
  let count = 0;
  for (let y = 0; y < before.height; y++) {
    for (let x = 0; x < before.width; x++) {
      const inside = x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
      if (!inside && changed(x, y)) count++;
    }
  }
  return count;
}

/** How many pixels change between the two pictures inside `box`, 1px in from its edge. */
function changedInside(before: Image, after: Image, box: Box): number {
  const changed = changedAt(before, after);
  let count = 0;
  for (let y = box.y + 1; y < box.y + box.height - 1; y++) {
    for (let x = box.x + 1; x < box.x + box.width - 1; x++) if (changed(x, y)) count++;
  }
  return count;
}

/** The ring off, on the links that take focus: what changes then is text. */
const RING_OFF = '[data-cut-link] { outline-style: none !important; box-shadow: none !important; }';

/** Tabs from the button before the links to each link in turn and reads its ring (see above). */
async function cutLinkRings(page: Page): Promise<RingSides[]> {
  const links = await page.locator('[data-cut-link]').evaluateAll(els => els.map(el => el.getAttribute('data-cut-link')!));
  expect(links).toHaveLength(8);
  await page.locator(T('rc-cut-links')).scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);

  // the fixtures do what they say: each is a link, a clamp holds more than two lines, a truncated
  // line is wider than its box, and the block keeps the rings on screen
  const view = page.viewportSize()!;
  const setup = await page.locator('[data-cut-link]').evaluateAll((els, view) => els.map((el) => {
    const name = el.getAttribute('data-cut-link')!;
    const clamp = el.closest('[data-cut-box]') ?? el;
    const range = document.createRange();
    range.selectNodeContents(clamp);
    const lines = new Set(Array.from(range.getClientRects()).map(rect => Math.round(rect.top))).size;
    const r = el.getBoundingClientRect();
    const problems: string[] = [];
    if (el.tagName !== 'A' || !el.hasAttribute('href')) problems.push(`renders a <${el.tagName.toLowerCase()}>, not a link`);
    if (name.includes('lineClamp2') && lines <= 2) problems.push(`holds ${lines} lines, so nothing is clamped`);
    const c = clamp.getBoundingClientRect();
    if (clamp !== el && (r.top >= c.top + c.height / 2 || r.left < c.left + 12 || r.right > c.right - 12)) problems.push('is not inside the first line of its clamp');
    if (name.includes('truncate') && range.getBoundingClientRect().width <= r.width + 1) problems.push('fits its box, so nothing is truncated');
    if (r.left < 12 || r.right > view.width - 12 || r.top < 12 || r.bottom > view.height - 12) problems.push('is too near the edge of the screen');
    return problems.length ? `${name}: ${problems.join(', ')}` : '';
  }).filter(Boolean), view);
  expect(setup).toEqual([]);

  const out: RingSides[] = [];
  for (const link of links) {
    const target = page.locator(`[data-cut-link="${link}"]`);
    const clamp = page.locator(`[data-cut-box="${link}"]`);
    const clampTarget = (await clamp.count()) ? clamp : target;
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const rect = (await target.boundingBox())!;
    const clampRect = (await clampTarget.boundingBox())!;
    const lh = await clampTarget.evaluate(el => parseFloat(getComputedStyle(el).lineHeight) || 24);
    // the clamp's box and 12px around it, and a line more below it, where the lines it hides would show
    const clip = {
      x: Math.floor(clampRect.x) - 12,
      y: Math.floor(clampRect.y) - 12,
      width: Math.ceil(clampRect.x + clampRect.width) - Math.floor(clampRect.x) + 24,
      height: Math.ceil(clampRect.y + clampRect.height) - Math.floor(clampRect.y) + 24 + Math.ceil(lh),
    };
    const boxIn = (b: typeof rect) => ({
      x: Math.floor(b.x) - clip.x,
      y: Math.floor(b.y) - clip.y,
      width: Math.ceil(b.x + b.width) - Math.floor(b.x),
      height: Math.ceil(b.y + b.height) - Math.floor(b.y),
    });
    const before = decodePng(await page.screenshot({ clip, animations: 'disabled' }));

    // real keys: from the button before the links, Tab until the link has focus
    await page.locator(T('rc-cut-links-start')).focus();
    for (let i = 0; i < 10 && !(await target.evaluate(el => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    expect(await target.evaluate(el => el === document.activeElement), `Tab reaches ${link}`).toBe(true);
    expect(await target.boundingBox(), `${link} keeps its place when it takes focus`).toEqual(rect);
    expect(await target.evaluate(el => el.matches(':focus-visible')), `${link} takes keyboard focus (:focus-visible)`).toBe(true);
    await target.evaluate(el => el.getAnimations().forEach(a => a.finish()));
    const after = decodePng(await page.screenshot({ clip, animations: 'disabled' }));

    // the same focus with the ring off: only the text it hides can change outside the clamp's box
    await page.evaluate((css) => {
      const style = document.createElement('style');
      style.id = 'cut-link-ring-off';
      style.textContent = css;
      document.head.append(style);
    }, RING_OFF);
    expect(await target.evaluate(el => el === document.activeElement && el.matches(':focus-visible')), `${link} keeps focus with its ring off`).toBe(true);
    const textOnly = decodePng(await page.screenshot({ clip, animations: 'disabled' }));
    await page.evaluate(() => document.getElementById('cut-link-ring-off')?.remove());

    // a clamp that takes focus itself: what changes inside its box when it takes focus
    const ownClamp = link.includes('lineClamp') && !(await clamp.count());
    out.push({
      link,
      ...ringSides(before, after, boxIn(rect)),
      hidden: changedOutside(before, textOnly, boxIn(clampRect)),
      ...(ownClamp ? { crossed: changedInside(before, after, boxIn(clampRect)) } : {}),
    });
  }
  return out;
}

/** The links whose ring does not show on every side, or whose clamp shows what it hides while focused. */
function cutRings(rings: RingSides[]): string[] {
  return rings.flatMap(({ link, hidden, crossed: _crossed, ...sides }) => [
    ...Object.entries(sides).filter(([, share]) => share < 0.75)
      .map(([side, share]) => `${link}: its ring shows on ${Math.round(share * 100)}% of its ${side} side`),
    ...(hidden > 0 ? [`${link}: ${hidden} pixels of the text its clamp hides show outside the clamp's box while it has focus`] : []),
  ]);
}

/** The clamps that take focus themselves and draw their ring over their own text. */
function crossedRings(rings: RingSides[]): string[] {
  const clamps = rings.filter(r => r.crossed !== undefined);
  expect(clamps.map(r => r.link)).toEqual(['Title lineClamp2', 'Text lineClamp2', 'Link lineClamp2', 'Text filled lineClamp2']);
  return clamps.filter(r => r.crossed! > 0)
    .map(r => `${r.link}: its ring crosses its text: ${r.crossed} pixels inside its box change when it takes focus`);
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

    test('a clamped Title, Text and Link that take focus draw their ring clear of their own text', async ({ page }) => {
      expect(crossedRings(await cutLinkRings(page))).toEqual([]);
    });

    test('a clamped Title, Text and Link that take focus draw their ring clear of their own text where the engine has no overflow-clip-margin', async ({ page }) => {
      test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
      expect(crossedRings(await cutLinkRings(page))).toEqual([]);
    });
  });
}
