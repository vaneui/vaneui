import { test, expect, type Page } from './base';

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
