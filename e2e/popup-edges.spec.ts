import { test, expect, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PopupEdgeFixtures'] });

// A popup opened toward a screen edge from a trigger near it. A fit-width Popup shrank into the
// sliver beside its trigger (73px) and broke its words mid-word instead of opening past the other
// edge of its trigger, as a Menu already did. And a popup or menu taller than the room on both sides
// of its trigger has to keep the trigger in view and scroll: WebKit kept such a menu as tall as its
// items, over its trigger.
// Runs on Firefox and WebKit in CI too (CROSS_ENGINE_SPECS in playwright.config.ts).

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

const boxOf = (loc: Locator): Promise<Box> => loc.evaluate((el) => {
  const b = el.getBoundingClientRect();
  return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
});
const viewportOf = (page: Page) => page.evaluate(() => ({
  width: document.documentElement.clientWidth, height: document.documentElement.clientHeight,
}));

function expectOnScreenAndOffTrigger(popup: Box, trigger: Box, view: { width: number; height: number }) {
  expect(popup.left).toBeGreaterThanOrEqual(-0.5);
  expect(popup.top).toBeGreaterThanOrEqual(-0.5);
  expect(popup.right).toBeLessThanOrEqual(view.width + 0.5);
  expect(popup.bottom).toBeLessThanOrEqual(view.height + 0.5);
  const covers = popup.left < trigger.right - 0.5 && popup.right > trigger.left + 0.5
    && popup.top < trigger.bottom - 0.5 && popup.bottom > trigger.top + 0.5;
  expect(covers, 'the popup leaves its trigger in view').toBe(false);
}

const CASES = ['right-bottom-start', 'right-top-start', 'left-bottom-end', 'left-top-end', 'right-bottom-start-wide'];

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="popup-edge-section"]', { state: 'attached' });
});

for (const [width, height] of [[1280, 800], [375, 667]] as const) {
  test.describe(`A popup opened toward a screen edge (${width}x${height})`, () => {
    test.use({ viewport: { width, height } });

    for (const id of CASES) {
      test(`${id}: opens past the trigger's other edge at a readable width`, async ({ page }) => {
        const trigger = page.getByTestId(`edge-${id}-trigger`);
        const popup = page.getByTestId(`edge-${id}-popup`);
        await trigger.click();
        await expect(popup).toBeVisible();

        const view = await viewportOf(page);
        const t = await boxOf(trigger);
        const p = await boxOf(popup);
        expectOnScreenAndOffTrigger(p, t, view);

        // how wide the content wants to be: its longest word (min-content) and its one-line
        // width (max-content), measured on a copy that nothing constrains
        const { actual, minContent, maxContent, floor, calcSize } = await popup.evaluate((el) => {
          const scroll = el.querySelector('.vane-popup-scroll') as HTMLElement;
          const measure = (width: string) => {
            const copy = scroll.cloneNode(true) as HTMLElement;
            Object.assign(copy.style, { position: 'absolute', visibility: 'hidden', width, minWidth: '0', maxWidth: 'none', maxHeight: 'none' });
            el.appendChild(copy);
            const w = copy.getBoundingClientRect().width;
            copy.remove();
            return w;
          };
          const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize);
          const minW = getComputedStyle(el).getPropertyValue('--popup-min-w').trim();
          return {
            actual: scroll.getBoundingClientRect().width,
            minContent: measure('min-content'),
            maxContent: measure('max-content'),
            floor: minW.endsWith('rem') ? parseFloat(minW) * rootFont : parseFloat(minW),
            calcSize: CSS.supports('min-width', 'calc-size(max-content, size)'),
          };
        });
        // no word is broken across lines
        expect(actual).toBeGreaterThanOrEqual(minContent - 1);
        // the content's own width, up to half the screen; without calc-size() at least the
        // size's minimum width
        const half = view.width / 2 - 16;
        const want = calcSize ? Math.min(maxContent, half) : Math.min(maxContent, floor, half);
        expect(actual).toBeGreaterThanOrEqual(want - 1);
        // it opened past the trigger's other edge, not toward the edge it is near
        if (id.startsWith('right')) expect(p.right).toBeLessThanOrEqual(t.right + 1);
        else expect(p.left).toBeGreaterThanOrEqual(t.left - 1);
      });
    }

    for (const id of ['side-down', 'side-up']) {
      test(`${id}: a menu beside its trigger, taller than the screen, takes the roomier side and scrolls`, async ({ page }) => {
        const trigger = page.getByTestId(`edge-${id}-trigger`);
        const popup = page.getByTestId(`edge-${id}-popup`);
        await trigger.click();
        await expect(popup).toBeVisible();

        const view = await viewportOf(page);
        const t = await boxOf(trigger);
        const p = await boxOf(popup);
        expectOnScreenAndOffTrigger(p, t, view);
        // beside the trigger, and as tall as the room from the trigger's top edge down or from its
        // bottom edge up, whichever is larger
        expect(p.left).toBeGreaterThanOrEqual(t.right - 0.5);
        expect(p.height).toBeGreaterThanOrEqual(Math.max(view.height - t.top, t.bottom) - 2);
        if (id === 'side-down') expect(Math.abs(p.top - t.top)).toBeLessThanOrEqual(1);
        else expect(Math.abs(p.bottom - t.bottom)).toBeLessThanOrEqual(1);
        const scroll = popup.locator('.vane-popup-scroll');
        expect(await scroll.evaluate((el) => el.scrollHeight > el.clientHeight + 1)).toBe(true);
      });
    }

    test('a menu taller than the room on both sides of its trigger keeps the trigger in view and scrolls', async ({ page }) => {
      const trigger = page.getByTestId('edge-mid-trigger');
      const menu = page.getByTestId('edge-mid-menu');
      await trigger.click();
      await expect(menu).toBeVisible();

      const view = await viewportOf(page);
      const t = await boxOf(trigger);
      const m = await boxOf(menu);
      expectOnScreenAndOffTrigger(m, t, view);
      // the items that do not fit scroll inside the menu
      const scroll = menu.locator('.vane-popup-scroll');
      expect(await scroll.evaluate((el) => el.scrollHeight > el.clientHeight + 1)).toBe(true);
      // and the menu holds no empty band: its scroll box fills it
      const s = await boxOf(scroll);
      expect(m.bottom - s.bottom).toBeLessThanOrEqual(24);

      await page.keyboard.press('End');
      const last = page.getByTestId('edge-mid-item-14');
      await expect(last).toBeFocused();
      await expect.poll(() => last.evaluate((el) => {
        const box = el.closest('.vane-popup-scroll')!.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5;
      })).toBe(true);
    });

    // WebKit runs a popup's position-try options again from the first one on any style change
    // inside it (an item's hover color), and under that option the scroll box did not overflow, so
    // a scrolled menu jumped back to its top as the pointer crossed its items.
    for (const [id, testId] of [['mid', 'edge-mid-menu'], ['side-down', 'edge-side-down-popup']] as const) {
      test(`${id}: a scrolled menu keeps its scroll position while the pointer moves over its items`, async ({ page }) => {
        await page.getByTestId(`edge-${id}-trigger`).click();
        const menu = page.getByTestId(testId);
        await expect(menu).toBeVisible();
        const scroll = menu.locator('.vane-popup-scroll');
        await scroll.evaluate((el) => { el.scrollTop = 60; });
        const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        await frames();
        const start = await scroll.evaluate((el) => el.scrollTop);
        expect(start).toBeGreaterThan(0);

        const items = menu.getByRole('menuitem');
        // items well inside the scroll box, so focusing one on hover has nothing to scroll into view
        const inView: number[] = await items.evaluateAll((els) => els.flatMap((el, i) => {
          const box = el.closest('.vane-popup-scroll')!.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return r.top >= box.top + 8 && r.bottom <= box.bottom - 8 ? [i] : [];
        }));
        expect(inView.length).toBeGreaterThan(2);
        for (const i of inView.slice(0, 3)) {
          await items.nth(i).hover();
          await frames();
          expect(await scroll.evaluate((el) => el.scrollTop), `after hovering item ${i + 1}`).toBe(start);
        }
      });
    }
  });
}

// A popup given a width of its own (matchWidth, a width or a max-width) keeps it: the rule that
// grows a fit-width popup to its content (up to half the screen) left its words running past a
// 12rem popup and a matchWidth list, under a horizontal scroll bar.
test.describe('A popup with a width of its own', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const id of ['match', 'width', 'max-width']) {
    test(`${id}: keeps that width and wraps its words inside it`, async ({ page }) => {
      const trigger = page.getByTestId(`own-${id}-trigger`);
      const popup = page.getByTestId(`own-${id}-popup`);
      await trigger.click();
      await expect(popup).toBeVisible();

      const want = id === 'match' ? (await boxOf(trigger)).width : 192;
      const p = await boxOf(popup);
      expect(Math.abs(p.width - want)).toBeLessThanOrEqual(1);
      // the scroll box and the text in it stay inside the popup, with nothing to scroll sideways
      for (const part of [popup.locator('.vane-popup-scroll'), popup.locator('.vane-popup-scroll p')]) {
        const b = await boxOf(part);
        expect(b.left, 'starts inside the popup').toBeGreaterThanOrEqual(p.left - 0.5);
        expect(b.right, 'ends inside the popup').toBeLessThanOrEqual(p.right + 0.5);
      }
      const overflow = await popup.locator('.vane-popup-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow, 'nothing scrolls sideways').toBeLessThanOrEqual(1);
    });
  }
});
