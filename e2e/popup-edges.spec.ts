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

const frames = (page: Page, count = 2) => page.evaluate((n) => new Promise<void>((done) => {
  const next = () => { if (n-- > 0) requestAnimationFrame(next); else done(); };
  next();
}), count);
/** Whether an item shows inside the scroll box of its popup and inside the window: whole, or cut by no
 *  more than `cut` of its height. */
const isInView = (item: Locator, cut = 0) => item.evaluate((el, share) => {
  const box = el.closest('.vane-popup-scroll')!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const slack = 1 + r.height * share;
  return r.top >= Math.max(box.top, 0) - slack && r.bottom <= Math.min(box.bottom, window.innerHeight) + slack;
}, cut);

function expectOnScreenAndOffTrigger(popup: Box, trigger: Box, view: { width: number; height: number }) {
  expect(popup.left).toBeGreaterThanOrEqual(-0.5);
  expect(popup.top).toBeGreaterThanOrEqual(-0.5);
  expect(popup.right).toBeLessThanOrEqual(view.width + 0.5);
  expect(popup.bottom).toBeLessThanOrEqual(view.height + 0.5);
  const covers = popup.left < trigger.right - 0.5 && popup.right > trigger.left + 0.5
    && popup.top < trigger.bottom - 0.5 && popup.bottom > trigger.top + 0.5;
  expect(covers, 'the popup leaves its trigger in view').toBe(false);
}

/** What is wrong with the place of a popup, in words: it sits 4px from its trigger, on the side
 *  asked for or the one across, inside the window, and aligned as asked where that fits. */
const misplaced = (popup: Box, trigger: Box, place: string, view: { width: number; height: number }): string[] => {
  const [, side, align] = /^place(Top|Bottom|Left|Right)(Start|End)?$/.exec(place)!;
  const block = side === 'Top' || side === 'Bottom';
  const gaps = block ? [trigger.top - popup.bottom, popup.top - trigger.bottom] : [trigger.left - popup.right, popup.left - trigger.right];
  const wrong: string[] = [];
  if (!gaps.some((gap) => Math.abs(gap - 4) <= 1)) wrong.push(`${gaps.map(Math.round).join(' or ')}px from its trigger`);
  if (popup.left < -1 || popup.top < -1 || popup.right > view.width + 1 || popup.bottom > view.height + 1) {
    wrong.push(`out of the window (${[popup.left, popup.top, popup.right, popup.bottom].map(Math.round).join(', ')})`);
  }
  const [start, end, from, to, room] = block
    ? [popup.left, popup.right, trigger.left, trigger.right, view.width]
    : [popup.top, popup.bottom, trigger.top, trigger.bottom, view.height];
  const size = end - start;
  const aligned = align === 'Start' ? from : align === 'End' ? to - size : (from + to - size) / 2;
  if (aligned >= 0 && aligned + size <= room) {
    if (Math.abs(start - aligned) > 1) wrong.push(`${Math.round(start - aligned)}px off its alignment`);
  } else if (end < from || start > to) wrong.push('not level with its trigger');
  return wrong;
};

const CASES = ['right-bottom-start', 'right-top-start', 'left-bottom-end', 'left-top-end', 'right-bottom-start-wide'];

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="popup-edge-section"], [data-testid="popup-scroll-section"], [data-testid="popup-beside-section"]', { state: 'attached' });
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

// A popup taller than the room beside its trigger scrolls inside itself. WebKit runs its position
// options again from the first, uncapped one on every style change inside it (a hover, a focus, a
// scroll), and under that option there is nothing to scroll, so the list went back to its top: while
// the popup opened, after that (the script waited for an animationend, which WebKit does not send for
// an animation that is cut off) and each time the page scrolled, the window resized or a row arrived.
// Chromium drops no scroll position, but it draws an anchored box in its new place one frame after the
// page scrolled: measured before that, the popup was held where it had been, over its trigger.
// Popups on triggers in the page: a menu above its trigger and a menu beside it, open over 600 and 50ms,
// a plain popup of links at the default duration, and two menus with a limit of their own (320px), which
// the room beside the trigger is smaller than: with a limit, the uncapped option still leaves something to
// scroll, so WebKit cut a scroll position near the end of the list and kept one near its start.
test.describe('A popup that scrolls inside', () => {
  test.use({ sections: ['PopupScrollFixtures'], viewport: { width: 1000, height: 480 } });

  const partsOf = (page: Page, id: string) => {
    const popup = page.getByTestId(`scroll-${id}-popup`);
    return { popup, trigger: page.getByTestId(`scroll-${id}-trigger`), scroll: popup.locator('.vane-popup-scroll') };
  };
  /** Puts the trigger a little under the middle of the screen: more room above it than below, until
   *  the page scrolls by 60px. */
  const placeTrigger = async (page: Page, id: string) => {
    await partsOf(page, id).trigger.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 236));
    await frames(page);
  };
  // far enough down to tell, and within what every popup here can scroll; Firefox rounds it to a
  // device pixel
  const DOWN = 40;
  const scrollDown = (scroll: Locator) => scroll.evaluate((el, top) => { el.scrollTop = top; }, DOWN);
  const isDown = (scrollTop: number) => Math.abs(scrollTop - DOWN) <= 1;
  /** Every scroll position the browser draws from now on, read in a task right after each frame. */
  const watchDrawn = (scroll: Locator) => scroll.evaluateHandle((el) => {
    const drawn: number[] = [];
    const { port1, port2 } = new MessageChannel();
    const next = () => requestAnimationFrame(() => port2.postMessage(null));
    port1.onmessage = () => { drawn.push(el.scrollTop); if (el.isConnected) next(); };
    next();
    return drawn;
  });

  // three times: now and then WebKit does send the animationend of the shortest animation
  const OPENINGS = ['first', 'second', 'third'];

  for (const id of ['menu', 'side', 'plain', 'clamped'] as const) {
    test(`${id}: a scroll made as it opens stays while the pointer moves over its rows, during the open animation and after it`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      await placeTrigger(page, id);
      for (const opening of OPENINGS) {
        await trigger.click();
        await scroll.waitFor();
        // as soon as it is on the screen, where someone can scroll it
        await frames(page);
        await scrollDown(scroll);
        const at = await boxOf(popup);
        const seen: [string, number][] = [];
        const look = async (when: string) => { seen.push([when, await scroll.evaluate((el) => el.scrollTop)]); };
        // by coordinates: a locator's hover() waits until the popup stops moving
        for (const y of [60, 100]) {
          await page.mouse.move(at.left + 40, at.top + y);
          await frames(page);
          await look('the pointer over a row as it opens');
        }
        await expect(popup).toHaveAttribute('data-state', 'entered');
        await frames(page);
        await look('open');
        await page.mouse.move(at.left + 40, at.top + 60);
        await frames(page);
        await look('the pointer over a row once it is open');
        expect.soft(seen.filter(([, scrollTop]) => !isDown(scrollTop)), `${opening} opening: the list, scrolled down by ${DOWN}px, went elsewhere`).toEqual([]);

        // at rest it has the box it would have without the animation, which draws it at 95% of that
        // and up: its edge on its trigger's edge, 4px away from it, and data-placement names the side
        const t = await boxOf(trigger);
        const p = await boxOf(popup);
        const [edge, gap] = id === 'side' ? [p.bottom - t.bottom, p.left - t.right] : [p.left - t.left, t.top - p.bottom];
        expect(Math.abs(edge), 'its edge is on the edge of its trigger').toBeLessThanOrEqual(1);
        expect(Math.abs(gap - 4), 'it is 4px away from its trigger').toBeLessThanOrEqual(1);
        await expect(popup).toHaveAttribute('data-placement', id === 'side' ? 'right-end' : 'top-start');
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
      }
    });

    test(`${id}: it keeps its scroll position and goes to its new place when the page scrolls, the window resizes or its rows change`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      await placeTrigger(page, id);
      const open = async () => {
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(popup).toHaveAttribute('data-state', 'entered');
        await frames(page, 4);
      };
      const placed = async () => {
        const { left, top, right, bottom } = await boxOf(popup);
        return { left, top, right, bottom, side: await popup.getAttribute('data-placement') };
      };
      const setRows = (detail: string) => page.evaluate((rows) => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail: rows })); }, detail);
      const changes: [string, () => Promise<unknown>][] = [
        ['the page scrolls by 60px', () => page.evaluate(() => window.scrollBy(0, 60))],
        ['the window gets 6px shorter', async () => {
          await page.setViewportSize({ width: 1000, height: 474 });
          await page.waitForFunction(() => window.innerHeight === 474);
        }],
        ['a row is added at the end', () => setRows('add')],
        ['only three rows are left', () => setRows('few')],
      ];
      await open();
      for (const [what, change] of changes) {
        await scrollDown(scroll);
        await frames(page);
        const drawn = await watchDrawn(scroll);
        await change();
        await frames(page, 6);
        // it does not jump, not even for the frame in which the popup moves (three rows fit: there is
        // nothing left to scroll)
        if (what !== 'only three rows are left') {
          expect.soft((await drawn.jsonValue()).filter((scrollTop) => !isDown(scrollTop)), `${what}: the list, scrolled down by ${DOWN}px, was drawn elsewhere`).toEqual([]);
        }
        // the place the browser gives it now is the one a popup opened now takes
        const moved = await placed();
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
        await open();
        const fresh = await placed();
        const far = (['left', 'top', 'right', 'bottom'] as const).some((side) => Math.abs(moved[side] - fresh[side]) > 1);
        expect.soft(far ? moved : fresh, `${what}: it is where a popup opened now goes`).toEqual(fresh);
        expect.soft(moved.side, `${what}: data-placement names the side it is on`).toBe(fresh.side);
      }
    });
  }

  // a wheel or a flick scrolls the page in every frame for a while: the popup is let go and held again
  // many times, the last one after the page has stopped
  for (const id of ['menu', 'side'] as const) {
    test(`${id}: it is beside its trigger, at its scroll position, once a page that scrolled for many frames stops`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      await placeTrigger(page, id);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await scrollDown(scroll);
      await frames(page);
      const view = await viewportOf(page);
      for (const step of [5, -9, 3]) {
        await page.evaluate((by) => new Promise<void>((done) => {
          let left = 24;
          const next = () => { window.scrollBy(0, by); if (--left > 0) requestAnimationFrame(next); else done(); };
          next();
        }), step);
        await frames(page, 6);
        const when = `after 24 frames of ${step}px`;
        await expect(trigger, 'its trigger is on the screen').toBeInViewport({ ratio: 1 });
        expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), id === 'side' ? 'placeRightStart' : 'placeBottomStart', view), when).toEqual([]);
        expect.soft(isDown(await scroll.evaluate((el) => el.scrollTop)), `${when}: its list is where it was scrolled to`).toBe(true);
      }
    });
  }

  for (const id of ['menu', 'side', 'clamped', 'limited'] as const) {
    test(`${id}: the item a key moves focus to is in view, while the menu opens and after it`, async ({ page }) => {
      const { popup, trigger } = partsOf(page, id);
      await placeTrigger(page, id);
      const outOfView: string[] = [];
      const check = async (when: string, item: string) => {
        const focused = page.locator(':focus');
        await expect(focused).toHaveText(item);
        await frames(page);
        const inView = await focused.evaluate((el) => {
          const box = el.closest('.vane-popup-scroll')!.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
        });
        if (!inView) outOfView.push(`${when}: ${item}`);
      };
      const keys = [['Home', 'Saved filter 1'], ['End', 'Zoom to fit'], ['Home', 'Saved filter 1'], ['z', 'Zoom to fit']] as const;
      for (const opening of OPENINGS) {
        await trigger.focus();
        // ArrowUp on the closed trigger opens the menu on its last item; a letter goes to the next item
        // that starts with it
        await page.keyboard.press('ArrowUp');
        await check(`${opening} opening, ArrowUp on the trigger`, 'Zoom to fit');
        for (const [key, item] of keys) {
          await page.keyboard.press(key);
          await check(`${opening} opening, ${key} as it opens`, item);
        }
        await expect(popup).toHaveAttribute('data-state', 'entered');
        await check(`${opening} opening, open`, 'Zoom to fit');
        for (const [key, item] of keys) {
          await page.keyboard.press(key);
          await check(`${opening} opening, ${key} once it is open`, item);
        }
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
      }
      expect(outOfView, 'the item with focus is in view').toEqual([]);
    });
  }

  // The limit is 320px. In the short window the room beside the trigger is less, in the tall one more: there
  // the limit alone makes the menu scroll.
  for (const id of ['clamped', 'limited'] as const) {
    for (const [height, less] of [[480, 'less'], [900, 'more']] as const) {
      test(`${id}: with ${less} room than its own limit, its last item stays in view when it is opened with ArrowUp, after End and while the pointer moves over its rows`, async ({ page }) => {
        await page.setViewportSize({ width: 1000, height });
        const { popup, trigger, scroll } = partsOf(page, id);
        await placeTrigger(page, id);
        const wrong: string[] = [];
        const last = popup.getByRole('menuitem').last();
        const check = async (when: string) => {
          await frames(page);
          if (!(await isInView(last))) wrong.push(when);
        };
        for (const opening of OPENINGS) {
          await trigger.focus();
          await page.keyboard.press('ArrowUp');
          await expect(last).toBeFocused();
          await check(`${opening} opening, ArrowUp on the trigger`);
          await expect(popup).toHaveAttribute('data-state', 'entered');
          await check(`${opening} opening, open`);
          await page.keyboard.press('Home');
          await page.keyboard.press('End');
          await expect(last).toBeFocused();
          await check(`${opening} opening, End`);
          const p = await boxOf(popup);
          for (const up of [60, 100]) {
            await page.mouse.move(p.left + 40, p.bottom - up);
            await check(`${opening} opening, the pointer over the row ${up}px above its end`);
          }
          // it is as tall as its limit or the room, whichever is less, and 4px from its trigger
          const t = await boxOf(trigger);
          const room = Math.max(t.top, height - t.bottom) - 4;
          expect.soft(Math.abs(p.height - Math.min(320, room)), `its height (${p.height}) is the smaller of 320 and ${room}`).toBeLessThanOrEqual(1);
          expect.soft(misplaced(p, t, 'placeBottomStart', await viewportOf(page)), `${opening} opening`).toEqual([]);
          expect.soft(await scroll.evaluate((el) => el.scrollHeight > el.clientHeight + 1), 'it scrolls inside').toBe(true);
          await page.mouse.move(1, 1);
          await page.keyboard.press('Escape');
          await expect(popup).toHaveCount(0);
        }
        expect(wrong, 'the last item is out of view').toEqual([]);
      });
    }

    // the room grows past the limit, which stops it from then on, and shrinks again
    test(`${id}: its list stays where it is as the window grows past its own limit and back`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      await placeTrigger(page, id);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await scrollDown(scroll);
      for (const height of [900, 480]) {
        await page.setViewportSize({ width: 1000, height });
        await page.waitForFunction((px) => window.innerHeight === px, height);
        await frames(page, 6);
        const t = await boxOf(trigger);
        const p = await boxOf(popup);
        const room = Math.max(t.top, height - t.bottom) - 4;
        expect.soft(Math.abs(p.height - Math.min(320, room)), `window ${height}px tall: its height (${p.height}) is the smaller of 320 and ${room}`).toBeLessThanOrEqual(1);
        expect.soft(misplaced(p, t, 'placeBottomStart', await viewportOf(page)), `window ${height}px tall`).toEqual([]);
        expect.soft(isDown(await scroll.evaluate((el) => el.scrollTop)), `window ${height}px tall: its list is where it was scrolled to`).toBe(true);
      }
    });
  }
});

// On a scrolled page WebKit places a popup one page scroll away from its trigger when the trigger sits in
// another fixed box: an item of a menu, a button in a fixed bar or a dialog. The library looked for that
// only along the axis the popup opens on, so a submenu opened 300px over its item on a page scrolled
// down by 300px, and a popup under a button of a bar went as far left on a page scrolled sideways.
test.describe('A popup whose trigger sits in a fixed box, on a scrolled page', () => {
  test.use({ sections: ['PopupBesideFixtures'], viewport: { width: 1000, height: 480 } });

  const middle = { left: 400, top: 220 };
  const SIDES = ['Right', 'Left', 'Bottom', 'Top'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
  const CORNERS: [string, Record<string, number>][] = [
    // no room on the side asked for
    ['placeRightStart', { right: 8, top: 220 }], ['placeBottomEnd', { left: 400, bottom: 8 }],
    // nor for the alignment asked for
    ['placeRightStart', { left: 400, bottom: 8 }], ['placeLeftEnd', { left: 400, top: 8 }], ['placeRight', { left: 400, top: 8 }],
    ['placeBottomStart', { right: 8, top: 220 }], ['placeTopEnd', { left: 8, top: 220 }],
  ];

  type Bar = {
    at: Record<string, number>;
    kind?: 'popup' | 'menu' | 'tooltip';
    place?: string;
    rows?: number;
    limit?: { by: 'clampHeight' | 'style' | 'class'; max: number };
  };
  const barParts = (page: Page) => ({ trigger: page.getByTestId('beside-bar-trigger'), popup: page.getByTestId('beside-bar-popup') });
  /** Moves the bar, opens what it holds from the keyboard and waits until that has its place. */
  const openBar = async (page: Page, bar: Bar) => {
    const { trigger, popup } = barParts(page);
    await page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:bar', { detail })); }, bar);
    await frames(page);
    // a tooltip opens on focus from the keyboard, the others on Enter
    await page.keyboard.press('Shift');
    await trigger.focus();
    if (bar.kind !== 'tooltip') await page.keyboard.press('Enter');
    await expect(popup).toBeVisible();
    await frames(page, 4);
    return { trigger: await boxOf(trigger), popup: await boxOf(popup) };
  };
  const closeBar = async (page: Page) => {
    await page.keyboard.press('Escape');
    await expect(barParts(page).popup).toHaveCount(0);
  };
  const barName = ({ kind = 'popup', place, at }: Bar) => `${kind} ${place ?? ''}, trigger at ${Object.entries(at).join(' ')}`;
  /** Gives the page a size and a direction and scrolls it. */
  const scrollPage = async (page: Page, { width, height, dir = 'ltr', x, y }: { width: number; height?: number; dir?: 'ltr' | 'rtl'; x: number; y: number }) => {
    const size = await page.evaluate((to) => {
      document.documentElement.dir = to.dir;
      document.body.style.minWidth = `${to.width}px`;
      if (to.height) Object.assign(document.getElementById('root')!.style, { height: `${to.height}px`, overflow: 'hidden' });
      window.scrollTo(to.x, to.y);
      const { scrollWidth, scrollHeight } = document.documentElement;
      return { width: scrollWidth, height: to.height && scrollHeight };
    }, { width, height, dir, x, y });
    expect(size, 'the size of the page').toEqual({ width, height });
    await expect.poll(() => page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([x, y]);
  };

  for (const [direction, x, y] of [['down by 300px', 0, 300], ['sideways by 300px', 300, 0], ['down by 60px', 0, 60]] as const) {
    test(`a popup on a button in a fixed bar opens beside it on a page scrolled ${direction}`, async ({ page }) => {
      await scrollPage(page, { width: 3000, x, y });
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const [place, at] of [...SIDES.map((side) => [side, middle] as const), ...CORNERS]) {
        const { popup, trigger } = await openBar(page, { place, at });
        wrong.push(...misplaced(popup, trigger, place, view).map((what) => `${barName({ place, at })}: ${what}`));
        await closeBar(page);
      }
      expect(wrong).toEqual([]);
    });
  }

  // The room WebKit gives such a popup differs by axis: the window's on one and the page's on the other,
  // once the page is only a little larger than the window that way. And a right-to-left page reaches to the
  // left of where it starts, to negative scroll offsets. Both sent popups off the screen, or left them 300px
  // from their trigger, the ones with no placement of their own (under the trigger) and tooltips too.
  const PAGES: [string, { width: number; height: number }, Parameters<typeof scrollPage>[1], Record<string, number>[]][] = [
    ['a little wider than the window and scrolled down', { width: 375, height: 667 }, { width: 385, x: 0, y: 700 }, [{ right: 16, bottom: 16 }, { left: 16, bottom: 16 }, { right: 16, top: 16 }]],
    ['a little wider than the window and scrolled down and to its end', { width: 375, height: 667 }, { width: 385, x: 10, y: 700 }, [{ right: 16, bottom: 16 }, { left: 16, top: 300 }]],
    ['a little taller than the window and scrolled sideways', { width: 1000, height: 480 }, { width: 3000, height: 490, x: 300, y: 0 }, [{ right: 16, bottom: 16 }, { left: 16, bottom: 16 }]],
    ['that runs right to left and is scrolled sideways', { width: 1000, height: 480 }, { width: 3000, dir: 'rtl', x: -300, y: 0 }, [{ left: 8, top: 220 }, { left: 100, top: 220 }, { right: 16, bottom: 16 }]],
    ['that runs right to left, is a little wider than the window and scrolled down and to its end', { width: 375, height: 667 }, { width: 385, dir: 'rtl', x: -10, y: 700 }, [{ right: 16, bottom: 16 }, { left: 16, top: 300 }]],
  ];
  for (const [what, viewport, size, spots] of PAGES) {
    test.describe(`on a page ${what}`, () => {
      test.use({ viewport });

      test('a popup or tooltip on a button in a fixed bar opens beside it, near every edge', async ({ page }) => {
        await scrollPage(page, size);
        const view = await viewportOf(page);
        const wrong: string[] = [];
        const bars = spots.flatMap((at): Bar[] => [{ at }, { kind: 'tooltip', at }, ...SIDES.map((place) => ({ place, at }))]);
        for (const bar of bars) {
          const { popup, trigger } = await openBar(page, bar);
          const place = bar.place ?? (bar.kind === 'tooltip' ? 'placeTop' : 'placeBottom');
          // one centred beside its trigger that has no room on that side is kept in the window by the browser,
          // over its trigger
          const over = /^place(Left|Right)$/.test(place) && popup.left < trigger.right && popup.right > trigger.left;
          wrong.push(...misplaced(popup, trigger, place, view)
            .filter((mistake) => !over || mistake.startsWith('out of'))
            .map((mistake) => `${barName(bar)}: ${mistake}`));
          await closeBar(page);
        }
        expect(wrong).toEqual([]);
      });
    });
  }

  /** Opens the menu in the page, its trigger near the top of the window, and a submenu of it. */
  const openSubmenu = async (page: Page, id: 'short' | 'long') => {
    await page.getByTestId('beside-menu-trigger').evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 60));
    expect(await page.evaluate(() => window.scrollY), 'the page is scrolled').toBeGreaterThan(200);
    await page.getByTestId('beside-menu-trigger').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(':focus')).toHaveText('Rename');
    const trigger = page.getByTestId(`beside-${id}-trigger`);
    for (let i = 0; i < (id === 'short' ? 1 : 2); i++) await page.keyboard.press('ArrowDown');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('ArrowRight');
    const popup = page.getByTestId(`beside-${id}-submenu`);
    await expect(popup).toHaveAttribute('data-state', 'entered');
    await frames(page, 4);
    return { trigger, popup };
  };

  test('a submenu opens beside its item, and stays there as the page scrolls', async ({ page }) => {
    const { trigger, popup } = await openSubmenu(page, 'short');
    const view = await viewportOf(page);
    expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), 'placeRightStart', view), 'as it opened').toEqual([]);
    await page.evaluate(() => window.scrollBy(0, -50));
    await frames(page, 6);
    expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), 'placeRightStart', view), 'after the page scrolled').toEqual([]);
    await page.keyboard.press('End');
    await expect(popup.getByRole('menuitem').last()).toBeFocused();
    expect(await isInView(popup.getByRole('menuitem').last())).toBe(true);
  });

  test('a submenu taller than the window stays inside it and every item can be reached, also after the page scrolls', async ({ page, browserName }) => {
    const { trigger, popup } = await openSubmenu(page, 'long');
    const view = await viewportOf(page);
    const last = popup.getByRole('menuitem').last();
    const check = async (when: string) => {
      expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), 'placeRightStart', view), when).toEqual([]);
      const hidden: string[] = [];
      for (let i = 1; i <= 30; i++) {
        await page.keyboard.press(i === 1 ? 'Home' : 'ArrowDown');
        const focused = page.locator(':focus');
        await expect(focused).toHaveText(`Folder ${i}`);
        // Firefox scrolls to an item that takes focus only when none of it shows
        if (!(await isInView(focused, browserName === 'firefox' ? 0.5 : 0))) hidden.push(`Folder ${i}`);
      }
      expect.soft(hidden, `${when}: out of view while it has focus`).toEqual([]);
    };
    await check('as it opened');
    for (const by of [40, -70]) {
      await page.evaluate((top) => window.scrollBy(0, top), by);
      await frames(page, 6);
      // the last item has focus: with more room under the trigger it stays in view, with less the
      // submenu gets shorter and may cut it, as every scroll box does
      if (by > 0) expect.soft(await isInView(last), `the page scrolled by ${by}px: the item with focus is in view`).toBe(true);
      await check(`after the page scrolled by ${by}px`);
    }
  });

  // both limits are at work: the room beside its trigger, and the 20rem a popup of its size grows to
  for (const scrolled of [0, 300]) {
    test(`a centred popup longer than its own size stays inside a short window and scrolls to its end (page scrolled by ${scrolled}px)`, async ({ page, browserName }) => {
      await page.evaluate((top) => window.scrollTo(0, top), scrolled);
      await page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:bar', { detail })); }, { place: 'placeBottom', at: { left: 400, top: 200 }, rows: 24 });
      await frames(page);
      const trigger = page.getByTestId('beside-bar-trigger');
      const popup = page.getByTestId('beside-bar-popup');
      await trigger.click();
      await expect(popup).toBeVisible();
      await frames(page, 4);
      const last = popup.locator('.vane-popup-scroll button').last();
      await popup.locator('.vane-popup-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await frames(page, 4);
      // Chromium tries no more than five position options, and the ones that cap a centred popup come
      // after five others: there it stays in the window at its own size, over its trigger
      const wrong = misplaced(await boxOf(popup), await boxOf(trigger), 'placeBottom', await viewportOf(page));
      expect.soft(browserName === 'chromium' ? wrong.filter((what) => what.startsWith('out of')) : wrong).toEqual([]);
      expect.soft(await isInView(last), 'its last row is in view').toBe(true);
      // the pointer over a row is a style change inside it
      await last.hover();
      await frames(page, 4);
      expect.soft(await isInView(last), 'its last row stays in view').toBe(true);
    });
  }

  // A popup placed by script above or below its trigger was as tall as the room there, whatever its own limit
  // said: a menu held to 320px filled an 856px room. The browser places the others: they are the control.
  // 200px is less than any room here, 600px more than some; a popup of links has a limit by its size too,
  // which only clampHeight moves.
  const LIMITS = {
    menu: [{ by: 'clampHeight', max: 200 }, { by: 'clampHeight', max: 600 }, { by: 'style', max: 200 }, { by: 'style', max: 600 }, { by: 'class', max: 200 }],
    popup: [{ by: 'clampHeight', max: 200 }, { by: 'clampHeight', max: 600 }, { by: 'style', max: 200 }, { by: 'class', max: 200 }],
  } as const;
  const LIMIT_SPOTS: [string, Record<string, number>][] = [
    ['placeBottomStart', { left: 400, top: 60 }], ['placeBottomEnd', { left: 400, top: 420 }],
    ['placeTopStart', { left: 400, bottom: 60 }], ['placeTopEnd', { left: 400, top: 460 }],
    ['placeRightStart', { left: 400, top: 60 }],
  ];
  const expectOwnLimitKept = async (page: Page, kind: 'menu' | 'popup') => {
    const view = await viewportOf(page);
    const wrong: string[] = [];
    for (const [place, at] of LIMIT_SPOTS) {
      for (const limit of LIMITS[kind]) {
        const { popup, trigger } = await openBar(page, { kind, place, at, limit, rows: 40 });
        const name = `${place}, trigger at ${Object.entries(at).join(' ')}, ${limit.max}px by ${limit.by}`;
        // the smaller of its limit and the room on the side it takes: the one asked for, or the roomier one
        const rooms = /Top|Bottom/.test(place) ? [trigger.top - 4, view.height - trigger.bottom - 4] : [trigger.bottom, view.height - trigger.top];
        const height = Math.min(limit.max, Math.max(...rooms));
        if (Math.abs(popup.height - height) > 1) wrong.push(`${name}: ${Math.round(popup.height)}px tall, not ${Math.round(height)}px`);
        wrong.push(...misplaced(popup, trigger, place, view).map((what) => `${name}: ${what}`));
        // and its last row can be reached
        const { popup: opened } = barParts(page);
        const last = opened.locator('.vane-popup-scroll button').last();
        if (kind === 'menu') await page.keyboard.press('End');
        else await opened.locator('.vane-popup-scroll').evaluate((el) => { el.scrollTop = el.scrollHeight; });
        await frames(page);
        if (!(await isInView(last))) wrong.push(`${name}: its last row is out of view`);
        await closeBar(page);
      }
    }
    expect(wrong).toEqual([]);
  };

  test.describe('with a height limit of its own', () => {
    test.use({ viewport: { width: 1000, height: 900 } });

    for (const kind of ['menu', 'popup'] as const) {
      for (const y of [0, 300]) {
        test(`a long ${kind} is as tall as its limit or the room beside its trigger, whichever is less (page scrolled by ${y}px)`, async ({ page }) => {
          await scrollPage(page, { width: 1000, x: 0, y });
          await expectOwnLimitKept(page, kind);
        });
      }

      // The same script places every popup in a browser without anchor positioning (before Safari 26 and
      // Firefox 147): the check Popup.tsx makes is answered as one of those does.
      test(`a long ${kind} is as tall as its limit or the room beside its trigger, whichever is less, without anchor positioning`, async ({ page, testPage }) => {
        await page.addInitScript(() => {
          const supports = CSS.supports.bind(CSS) as (...args: string[]) => boolean;
          CSS.supports = (...args: string[]) => !/position-area/.test(args[0]) && supports(...args);
        });
        await page.goto(testPage);
        await page.waitForSelector('[data-testid="popup-beside-section"]', { state: 'attached' });
        const { popup } = await openBar(page, { place: 'placeBottomStart', at: { left: 400, top: 60 } });
        expect(popup.height).toBeGreaterThan(50);
        expect(await barParts(page).popup.evaluate((el) => el.style.getPropertyValue('position-area')), 'the script places it').toBe('');
        await closeBar(page);
        await expectOwnLimitKept(page, kind);
      });
    }
  });
});

// The same for a long menu that is open while the page scrolls under it, there and back.
test.describe('A long menu beside a fixed trigger, open while the page scrolls', () => {
  test.use({ viewport: { width: 1000, height: 480 } });

  for (const id of ['side-down', 'side-up'] as const) {
    test(`${id}: it stays beside its trigger and inside the window, with the item that has focus in view`, async ({ page }) => {
      const trigger = page.getByTestId(`edge-${id}-trigger`);
      const popup = page.getByTestId(`edge-${id}-popup`);
      await trigger.click();
      await expect(popup).toBeVisible();
      await frames(page, 4);
      await page.keyboard.press('End');
      const last = popup.getByRole('menuitem').last();
      await expect(last).toBeFocused();
      const view = await viewportOf(page);
      for (const top of [300, 0]) {
        await page.evaluate((y) => window.scrollTo(0, y), top);
        await frames(page, 6);
        expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), 'placeRightStart', view), `page scrolled to ${top}px`).toEqual([]);
        // the trigger has not moved, so the menu has the room it had and its last item still shows
        if (top === 300) expect.soft(await isInView(last), `page scrolled to ${top}px: the item with focus is in view`).toBe(true);
        for (const key of ['Home', 'End']) {
          await page.keyboard.press(key);
          expect.soft(await isInView(page.locator(':focus')), `page scrolled to ${top}px, then ${key}: the item with focus is in view`).toBe(true);
        }
      }
    });
  }
});
