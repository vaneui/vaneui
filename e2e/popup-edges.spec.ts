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

/** What is wrong with the place of a popup, in words: it sits 4px from its trigger (or its own offset), on the
 *  side asked for or the one across, inside the window, and aligned as asked where that fits. */
const misplaced = (popup: Box, trigger: Box, place: string, view: { width: number; height: number }, offset = 4): string[] => {
  const [, side, align] = /^place(Top|Bottom|Left|Right)(Start|End)?$/.exec(place)!;
  const block = side === 'Top' || side === 'Bottom';
  const gaps = block ? [trigger.top - popup.bottom, popup.top - trigger.bottom] : [trigger.left - popup.right, popup.left - trigger.right];
  const wrong: string[] = [];
  if (!gaps.some((gap) => Math.abs(gap - offset) <= 1)) wrong.push(`${gaps.map(Math.round).join(' or ')}px from its trigger`);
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
  } else if (end < from - 1 || start > to + 1) wrong.push('not level with its trigger');
  return wrong;
};

/** What is wrong with the place of a list that is longer than the room beside its trigger, in words: it is where
 *  `misplaced` wants it, and as tall as the room on the roomier side, or as its own limit where that is less. A
 *  list on the left or right hangs from its trigger's top edge or stands on its bottom edge. */
const wrongWhenLong = async (popup: Locator, trigger: Locator, place: string, { limit = Infinity, offset = 4 } = {}): Promise<string[]> => {
  const [p, t, view] = [await boxOf(popup), await boxOf(trigger), await viewportOf(popup.page())];
  const wrong = misplaced(p, t, place, view, offset);
  const beside = /^place(Left|Right)/.test(place);
  const room = beside ? Math.max(t.bottom, view.height - t.top) : Math.max(t.top, view.height - t.bottom) - offset;
  const height = Math.min(room, limit);
  if (Math.abs(p.height - height) > 1) wrong.push(`${Math.round(p.height)}px tall, not ${Math.round(height)}px`);
  if (beside && !onAnEdge(p, t)) wrong.push('on neither edge of its trigger');
  if (!(await popup.locator('.vane-popup-scroll').evaluate((el) => el.scrollHeight > el.clientHeight + 1))) wrong.push('does not scroll inside');
  return wrong;
};
/** Whether a list on the left or right of a trigger that is above or below the window reaches out to it, and only to
 *  the edge that is nearer to the window. */
const reachesOut = (popup: Box, trigger: Box) => Math.abs(trigger.bottom <= 0 ? popup.top - trigger.bottom : popup.bottom - trigger.top) <= 1;
const onAnEdge = (popup: Box, trigger: Box) => Math.abs(popup.top - trigger.top) <= 1 || Math.abs(popup.bottom - trigger.bottom) <= 1;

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
  /** Scrolls the page until the trigger is `top` px from the top of the window. 236px is a little under the
   *  middle: more room above it than below, until the page scrolls by 60px. */
  const placeTrigger = async (page: Page, id: string, top = 236) => {
    await partsOf(page, id).trigger.evaluate((el, to) => window.scrollBy(0, el.getBoundingClientRect().top - to), top);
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
  /** A menu that opens moves focus to an item and scrolls its list there, on a busy machine also after a short
   *  open animation is over: a scroll or a key before that is lost. */
  const focusIsInside = (page: Page) => page.waitForFunction(() => !!document.activeElement?.closest('.vane-popup'));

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
      await focusIsInside(page);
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
      await focusIsInside(page);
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

  // A popup is let go, placed and held again only when something that decides its place has changed, and its
  // list is scrolled by script only where the browser lost its position. At the end of every opening, and each
  // time anything on the page scrolled, the script sent the list to its end and back: a smooth scroll or a
  // wheel turn that was under way stopped there.
  test.describe('while its list is still scrolling', () => {
    const setRows = async (page: Page, rows: number) => {
      await page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail })); }, rows);
      await frames(page);
    };
    /** Waits until the list has stood still for 300ms and 12 frames (a busy machine draws few), and tells how
     *  far down it is. */
    const comesToRest = (scroll: Locator) => scroll.evaluate((el) => new Promise<number>((done) => {
      let last = el.scrollTop;
      let since = performance.now();
      let still = 0;
      const next = () => {
        const now = performance.now();
        if (el.scrollTop !== last) { last = el.scrollTop; since = now; still = 0; }
        if (now - since > 300 && still++ >= 12) done(last); else requestAnimationFrame(next);
      };
      next();
    }));
    /** From now on every scroll box of the page scrolls smoothly, and so does the page. */
    const scrollSmoothly = (page: Page) => page.addStyleTag({ content: '* { scroll-behavior: smooth; }' });
    const open = async (page: Page, id: string, key = 'Enter') => {
      await partsOf(page, id).trigger.focus();
      await page.keyboard.press(key);
      await partsOf(page, id).scroll.waitFor();
      await focusIsInside(page);
    };
    const openAndRest = async (page: Page, id: string) => {
      await open(page, id);
      await expect(partsOf(page, id).popup).toHaveAttribute('data-state', 'entered');
      await frames(page, 6);
    };
    const close = async (page: Page, id: string) => {
      await page.keyboard.press('Escape');
      await expect(partsOf(page, id).popup).toHaveCount(0);
    };
    /** Another box on the page scrolls every 100ms from now on: a log, a chat, a carousel. */
    const scrollAnotherBox = (page: Page) => page.evaluate(() => {
      const box = document.createElement('div');
      box.style.cssText = 'position: fixed; left: 0; top: 0; width: 60px; height: 40px; overflow: auto';
      box.innerHTML = '<div style="height: 9000px"></div>';
      document.body.append(box);
      setInterval(() => { box.scrollTop += 5; }, 100);
    });

    test('plain: a row brought into view with a smooth scroll while the popup opens ends in view', async ({ page }) => {
      const { trigger, scroll } = partsOf(page, 'plain');
      await setRows(page, 60);
      await placeTrigger(page, 'plain');
      const hidden: string[] = [];
      for (const after of [50, 120, 170]) {
        await trigger.evaluate((el, ms) => new Promise<void>((done) => {
          (el as HTMLElement).click();
          const look = () => {
            const rows = document.querySelectorAll('[data-testid="scroll-plain-popup"] .vane-popup-scroll button');
            if (rows.length < 60) { requestAnimationFrame(look); return; }
            setTimeout(() => { rows[59].scrollIntoView({ behavior: 'smooth' }); done(); }, ms);
          };
          look();
        }), after);
        await comesToRest(scroll);
        if (!(await isInView(scroll.locator('button').last()))) hidden.push(`${after}ms after the popup opened`);
        await close(page, 'plain');
      }
      expect(hidden, 'the row is out of view').toEqual([]);
    });

    test('items: the last item comes into view on a page that scrolls smoothly, with ArrowUp on the trigger and with End while the menu opens', async ({ page }) => {
      const { popup, scroll } = partsOf(page, 'items');
      await placeTrigger(page, 'items');
      await scrollSmoothly(page);
      const last = popup.getByRole('menuitem').last();
      const hidden: string[] = [];
      const check = async (when: string) => {
        await expect(last).toBeFocused();
        await comesToRest(scroll);
        if (!(await isInView(last))) hidden.push(when);
        await close(page, 'items');
      };
      for (const opening of OPENINGS) {
        await open(page, 'items', 'ArrowUp');
        await check(`${opening} opening, ArrowUp on the trigger`);
      }
      for (const after of [0, 80, 150]) {
        await open(page, 'items');
        await page.waitForTimeout(after);
        await page.keyboard.press('End');
        await check(`End ${after}ms after the menu opened`);
      }
      expect(hidden, 'the last item is out of view').toEqual([]);
    });

    test('items: End reaches the last item of an open menu on a page that scrolls smoothly, also when the page scrolls on the way there', async ({ page, browserName }) => {
      const { popup, trigger, scroll } = partsOf(page, 'items');
      await placeTrigger(page, 'items');
      await scrollSmoothly(page);
      const last = popup.getByRole('menuitem').last();
      const wrong: string[] = [];
      for (const by of [0, 20, -20]) {
        await openAndRest(page, 'items');
        await page.keyboard.press('End');
        await page.waitForTimeout(100);
        const before = await scroll.evaluate((el, top) => {
          if (top) window.scrollBy({ top, behavior: 'instant' });
          return el.scrollTop;
        }, by);
        const at = await comesToRest(scroll);
        await expect(last).toBeFocused();
        const when = `the page scrolled by ${by}px`;
        // WebKit loses the position of a popup that moves, and with it the scroll that is under way: the list
        // may stop where it was, but goes no further back
        if (browserName === 'webkit' && by) {
          if (at < before - 1) wrong.push(`${when}: the list went back from ${before} to ${at}`);
        } else if (!(await isInView(last))) wrong.push(`${when}: the last item is out of view`);
        wrong.push(...misplaced(await boxOf(popup), await boxOf(trigger), 'placeBottomStart', await viewportOf(page)).map((what) => `${when}: ${what}`));
        await close(page, 'items');
      }
      expect(wrong).toEqual([]);
    });

    test('items: a wheel turn moves the list as far while the menu opens as once it is open', async ({ page }) => {
      const { popup, scroll } = partsOf(page, 'items');
      await placeTrigger(page, 'items');
      await openAndRest(page, 'items');
      const { left, top } = await boxOf(popup);
      const turn = async (times: number) => {
        for (let i = 0; i < times; i++) {
          if (i) await page.waitForTimeout(40);
          await page.mouse.wheel(0, 120);
        }
        return comesToRest(scroll);
      };
      await page.mouse.move(left + 40, top + 60);
      const once = await turn(1);
      await close(page, 'items');
      await openAndRest(page, 'items');
      const thrice = await turn(3);
      await close(page, 'items');
      expect(once, 'the list moves').toBeGreaterThan(50);
      expect(thrice, 'and further with three turns').toBeGreaterThan(once + 50);

      const short: string[] = [];
      for (const [after, times] of [[0, 1], [100, 1], [160, 1], [60, 3], [140, 3]]) {
        await open(page, 'items');
        await page.waitForTimeout(after);
        const at = await turn(times);
        const want = times === 1 ? once : thrice;
        if (Math.abs(at - want) > 2) short.push(`${times} turned ${after}ms after the menu opened: ${at}px, not ${want}px`);
        await close(page, 'items');
      }
      expect(short).toEqual([]);
    });

    test('items: a smooth scroll and a wheel turn run to their end while another box on the page scrolls', async ({ page }) => {
      const { popup, scroll } = partsOf(page, 'items');
      await placeTrigger(page, 'items');
      const { left, top } = await (async () => { await openAndRest(page, 'items'); return boxOf(popup); })();
      await page.mouse.move(left + 40, top + 60);
      const turn = async () => { await page.mouse.wheel(0, 120); return comesToRest(scroll); };
      const alone = await turn();
      expect(alone, 'the list moves').toBeGreaterThan(50);
      await close(page, 'items');

      await scrollAnotherBox(page);
      await openAndRest(page, 'items');
      expect.soft(Math.abs((await turn()) - alone), 'px the wheel turn missed').toBeLessThanOrEqual(2);
      for (const item of [popup.getByRole('menuitem').last(), popup.getByRole('menuitem').first()]) {
        await item.evaluate((el) => el.scrollIntoView({ behavior: 'smooth' }));
        await comesToRest(scroll);
        expect.soft(await isInView(item), `"${await item.textContent()}" is in view`).toBe(true);
      }
    });
  });

  // A popup is measured where it is drawn, and a page may animate every change of a style. Then the popup was
  // measured on its way and held there, over its trigger or out of the window. Its place is never animated;
  // the app's own transitions are.
  test.describe('with a transition on everything', () => {
    const openMenu = async (page: Page, id: string) => {
      const { popup, trigger } = partsOf(page, id);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
    };
    /** What is wrong with the place of the open menu: it belongs beside its trigger and as tall as the room. */
    const wrongAt = (page: Page, id: string) => {
      const { popup, trigger } = partsOf(page, id);
      return wrongWhenLong(popup, trigger, id === 'side' ? 'placeRightStart' : 'placeBottomStart');
    };

    for (const [where, id, css] of [
      ['on the page', 'items', '* { transition: all .2s; }'],
      ['on the page', 'side', '* { transition: all .2s; }'],
      ['in its style', 'moving', ''],
    ] as const) {
      test(`${id}: it comes to rest beside its trigger, with \`transition: all .2s\` ${where}`, async ({ page }) => {
        if (css) await page.addStyleTag({ content: css });
        // it has been placed again, and a transition of 200ms that started then is over
        const rests = async () => { await frames(page, 6); await page.waitForTimeout(300); };
        await placeTrigger(page, id);
        for (const opening of OPENINGS) {
          await openMenu(page, id);
          await rests();
          expect.soft(await wrongAt(page, id), `${opening} opening`).toEqual([]);
          for (const by of [20, 45, -65]) {
            await page.evaluate((top) => window.scrollBy(0, top), by);
            await rests();
            expect.soft(await wrongAt(page, id), `${opening} opening, the page scrolled by ${by}px`).toEqual([]);
          }
          await page.keyboard.press('Escape');
          await expect(partsOf(page, id).popup).toHaveCount(0);
        }
      });
    }

    test('items: it goes to its place at once, however long the transition is', async ({ page }) => {
      await page.addStyleTag({ content: '* { transition: all 2s; }' });
      await placeTrigger(page, 'items');
      await openMenu(page, 'items');
      await frames(page, 3);
      expect.soft(await wrongAt(page, 'items'), 'as soon as it is open').toEqual([]);
      for (const by of [20, 45, -65]) {
        await page.evaluate((top) => window.scrollBy(0, top), by);
        await frames(page, 6);
        expect.soft(await wrongAt(page, 'items'), `the page scrolled by ${by}px`).toEqual([]);
      }
    });

    test('menu: the open and close animations and the transitions of its colors run', async ({ page }) => {
      await page.addStyleTag({ content: `
        * { transition: all 2s; }
        [data-tone] :is(.vane-popup, .vane-menu-item) { background-color: rgb(255, 0, 0) !important; }
        [data-tone="dim"] :is(.vane-popup, .vane-menu-item) { background-color: rgb(0, 128, 0) !important; opacity: 0.5; }
      ` });
      const { popup, trigger } = partsOf(page, 'menu');
      await placeTrigger(page, 'menu');
      /** Waits until the popup is in this state, gives the page a tone, and tells a few frames later what runs on
       *  the popup and on its first item, each by the property it animates. In the page: the popup opens and
       *  closes in 600ms, and a busy machine needs a good part of that for a call from here. */
      const runningAs = (state: string, tone?: string) => page.evaluate(([wanted, name]) => new Promise<Record<'state' | 'popup' | 'item', string[]>>((done) => {
        const runningOn = (el: Element | null | undefined) => (el?.getAnimations() ?? [])
          .filter((a) => a.playState === 'running')
          .map((a) => (a as CSSTransition).transitionProperty ?? 'animation');
        let left = 4;
        const look = () => {
          const found = document.querySelector<HTMLElement>('[data-testid="scroll-menu-popup"]');
          const item = found?.querySelector('.vane-menu-item');
          if (left === 4 && !(found?.dataset.state === wanted && item)) { requestAnimationFrame(look); return; }
          if (left === 4 && name) document.documentElement.dataset.tone = name;
          if (left-- > 0) { requestAnimationFrame(look); return; }
          done({ state: [found?.dataset.state ?? 'gone'], popup: runningOn(found), item: runningOn(item) });
        };
        look();
      }), [state, tone]);

      const opening = runningAs('entering', 'red');
      await trigger.focus();
      await page.keyboard.press('Enter');
      let running = await opening;
      expect(running.state).toEqual(['entering']);
      expect.soft(running.popup, 'as it opens').toEqual(expect.arrayContaining(['animation', 'background-color']));
      expect.soft(running.item, 'its item, as it opens').toContain('background-color');

      // once it is open, and red: the page scrolls, so it is placed again, in the middle of the next change
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await expect(popup).toHaveCSS('background-color', 'rgb(255, 0, 0)');
      await runningAs('entered', 'dim');
      await page.evaluate(() => window.scrollBy(0, 20));
      await frames(page, 6);
      running = await runningAs('entered');
      expect.soft(running.popup, 'as it is placed again').toEqual(expect.arrayContaining(['background-color', 'opacity']));
      expect.soft(running.item, 'its item, as the menu is placed again').toEqual(expect.arrayContaining(['background-color', 'opacity']));
      expect.soft(await wrongAt(page, 'menu'), 'and it is in its new place').toEqual([]);

      const closing = runningAs('exiting');
      await page.keyboard.press('Escape');
      running = await closing;
      expect.soft(running.popup, 'as it closes').toContain('animation');
    });
  });

  // The list of a plain popup grows to 20rem and scrolls from there on: a limit of its size, not of the popup
  // itself, which the browser places again only when it is let go and held as one that the room makes shorter.
  test('centred: a long popup of links beside its trigger stays inside the window as the page scrolls', async ({ page, browserName }) => {
    const { popup, trigger } = partsOf(page, 'centred');
    const view = await viewportOf(page);
    const open = async () => {
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await frames(page, 4);
    };
    await placeTrigger(page, 'centred');
    await open();
    expect((await boxOf(popup)).height, 'it is as tall as its own limit').toBeLessThan(view.height - 100);
    // Firefox 150 and WebKit 26 keep a centred popup in the window only when its trigger is not in the scrolled
    // page, also as it opens: there it goes where they put one, near the middle of the window
    const pushes = browserName === 'chromium';
    for (const top of pushes ? [376, 40, 236] : [376, 296, 236]) {
      await trigger.evaluate((el, to) => window.scrollBy(0, el.getBoundingClientRect().top - to), top);
      await frames(page, 6);
      const [p, t] = [await boxOf(popup), await boxOf(trigger)];
      const when = `its trigger ${top}px from the top of the window`;
      expect.soft(misplaced(p, t, 'placeRight', view).filter((what) => pushes || !what.startsWith('out of')), when).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(popup).toHaveCount(0);
      await open();
      const fresh = await boxOf(popup);
      expect.soft([p.left, p.top, p.height].map(Math.round), `${when}: it is where a popup opened now goes`).toEqual([fresh.left, fresh.top, fresh.height].map(Math.round));
    }
  });

  // Such a list is placed by script, which has to keep it beside its trigger, with the room there, whatever moves
  // the trigger and however quickly.
  test.describe('when its trigger moves', () => {
    const placeOf = (id: string) => (id === 'side' ? 'placeRightStart' : 'placeBottomStart');
    const openAt = async (page: Page, id: string, top?: number) => {
      const { popup, trigger } = partsOf(page, id);
      await placeTrigger(page, id, top);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await focusIsInside(page);
      await frames(page, 6);
    };
    const wrongAt = (page: Page, id: string, limit?: number) => {
      const { popup, trigger } = partsOf(page, id);
      return wrongWhenLong(popup, trigger, placeOf(id), { limit });
    };
    /** What stands above the trigger grows without scrolling the page: some browsers scroll by as much, to keep
     *  what is on the screen in place. */
    const withoutScrollAnchoring = (page: Page) => page.addStyleTag({ content: 'html { overflow-anchor: none; }' });
    const addBanner = (trigger: Locator, height: number) => trigger.evaluate((el, px) => {
      el.closest('section')!.insertAdjacentHTML('afterbegin', `<p style="height: ${px}px; margin: 0">New: saved views</p>`);
    }, height);

    // A pick adds a chip before the trigger, a banner arrives above it, a panel opens over 300ms: no scroll and no
    // resize tells of it. (A trigger that a transform moves is left out: Firefox moves no popup with one.)
    for (const id of ['menu', 'side']) {
      test(`${id}: it goes with a trigger that the layout moves, and its list stays where it was scrolled to`, async ({ page }) => {
        const { popup, trigger, scroll } = partsOf(page, id);
        await withoutScrollAnchoring(page);
        await openAt(page, id);
        await scrollDown(scroll);
        await frames(page, 6);
        const events = await page.evaluateHandle(() => {
          const seen: string[] = [];
          for (const type of ['scroll', 'resize']) {
            window.addEventListener(type, ({ target }) => { if (target === document || target === window) seen.push(type); }, true);
          }
          return seen;
        });
        const view = await viewportOf(page);
        const moves: [string, () => Promise<unknown>][] = [
          ['a chip is added before it', () => trigger.evaluate((el) => { el.insertAdjacentHTML('beforebegin', '<span style="width: 90px">Overdue</span>'); })],
          ['a banner is added above it', () => addBanner(trigger, 40)],
          ['an animation has moved it half of its way', () => trigger.evaluate((el) => {
            const { style } = el as HTMLElement;
            Object.assign(style, { position: 'relative', transition: 'top .3s linear, left .3s linear', top: '0', left: '0' });
            el.getBoundingClientRect();
            Object.assign(style, { top: '60px', left: '80px' });
            for (const each of el.getAnimations()) { each.pause(); each.currentTime = 150; }
          })],
          ['the animation is over', () => trigger.evaluate((el) => { for (const each of el.getAnimations()) each.finish(); })],
        ];
        for (const [what, move] of moves) {
          const before = await boxOf(trigger);
          await move();
          await frames(page, 6);
          const after = await boxOf(trigger);
          expect(Math.hypot(after.left - before.left, after.top - before.top), `${what}: px the trigger moved`).toBeGreaterThan(20);
          expect.soft(misplaced(await boxOf(popup), after, placeOf(id), view), what).toEqual([]);
          expect.soft(isDown(await scroll.evaluate((el) => el.scrollTop)), `${what}: its list is where it was scrolled to`).toBe(true);
        }
        expect(await events.jsonValue(), 'the page did not scroll and the window did not resize').toEqual([]);
        // and it takes the room beside the new place as soon as something tells of it
        await page.evaluate(() => window.scrollBy(0, 10));
        await frames(page, 6);
        expect.soft(await wrongAt(page, id), 'then the page scrolled by 10px').toEqual([]);
        expect.soft(isDown(await scroll.evaluate((el) => el.scrollTop)), 'then the page scrolled by 10px: its list is where it was scrolled to').toBe(true);
      });
    }

    // the list opens downwards, so what moves its trigger down pushes the end of it out of the window
    test('items: a banner above the trigger that takes some of the room leaves its last item in reach', async ({ page }) => {
      const { popup, trigger } = partsOf(page, 'items');
      await withoutScrollAnchoring(page);
      await openAt(page, 'items', 120);
      expect(await wrongAt(page, 'items'), 'as it opened').toEqual([]);
      await addBanner(trigger, 60);
      await expect.poll(async () => misplaced(await boxOf(popup), await boxOf(trigger), placeOf('items'), await viewportOf(page))).toEqual([]);
      await page.keyboard.press('End');
      const last = popup.getByRole('menuitem').last();
      await expect(last).toBeFocused();
      await frames(page);
      expect(await isInView(last), 'the last item is in view').toBe(true);
    });

    // A turn of a wheel that does not scroll smoothly, a held key: the page jumps, and again a few frames later. The
    // list kept the height or the place it had before the last step. 320px is the limit of the second menu: the room
    // is more than that at first, and less after some of these.
    for (const [id, limit] of [['items', Infinity], ['limited', 320], ['side', Infinity]] as const) {
      test(`${id}: it is beside its trigger, with the room there, after the page scrolled by a few quick steps`, async ({ page }) => {
        const { trigger } = partsOf(page, id);
        await openAt(page, id);
        const wrong: string[] = [];
        for (const [by, times, every] of [[50, 2, 4], [50, 3, 2], [100, 2, 4], [100, 3, 3], [-50, 8, 6], [-100, 3, 1]]) {
          await placeTrigger(page, id, by > 0 ? 420 : 20);
          await frames(page, 12);
          await page.evaluate(([step, count, between]) => new Promise<void>((done) => {
            let steps = 0;
            let frame = 0;
            const next = () => {
              if (frame++ % between === 0) { window.scrollBy(0, step); steps++; }
              if (steps < count) requestAnimationFrame(next); else done();
            };
            requestAnimationFrame(next);
          }), [by, times, every]);
          await frames(page, 12);
          await expect(trigger, 'its trigger is on the screen').toBeInViewport({ ratio: 1 });
          wrong.push(...(await wrongAt(page, id, limit)).map((what) => `${times} steps of ${by}px, ${every} frames apart: ${what}`));
        }
        expect(wrong).toEqual([]);
      });
    }

    // The page scrolls and its trigger stays where it is, in a header that sticks to the top of the window. Tied to
    // such a trigger, the list went with the page in Firefox, out of the window. (By the wheel: Firefox moved no list
    // when a script called `scrollBy`.)
    test('items: it stays under a trigger that sticks to the top of the window, and its list where it was scrolled to, as the page scrolls', async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, 'items');
      await page.addStyleTag({ content: '[data-testid="popup-scroll-section"] { height: 2000px; }' });
      await trigger.evaluate((el) => { Object.assign(el.closest<HTMLElement>('.vane-row')!.style, { position: 'sticky', top: '8px' }); });
      // over the page, away from the list
      await page.mouse.move(980, 200);
      const wrong: string[] = [];
      for (const [by, turns] of [[300, 1], [100, 3], [50, 6], [-100, 3]]) {
        const name = `the wheel turned by ${turns} x ${by}px`;
        // it sticks from here on: the page goes on from where the last round left it
        await openAt(page, 'items', 8);
        wrong.push(...(await wrongAt(page, 'items')).map((what) => `${name}, as it opened: ${what}`));
        await scrollDown(scroll);
        await frames(page, 6);
        const [from, before] = [await page.evaluate(() => window.scrollY), await boxOf(trigger)];
        for (let i = 0; i < turns; i++) {
          await page.mouse.wheel(0, by);
          await page.waitForTimeout(30);
        }
        await expect.poll(() => page.evaluate(() => window.scrollY), `${name}: the page scrolled`).toBe(from + by * turns);
        await frames(page, 12);
        expect(await boxOf(trigger), `${name}: its trigger stays where it is`).toEqual(before);
        wrong.push(...(await wrongAt(page, 'items')).map((what) => `${name}: ${what}`));
        const at = await scroll.evaluate((el) => el.scrollTop);
        if (!isDown(at)) wrong.push(`${name}: its list went from ${DOWN}px to ${at}px`);
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
      }
      expect(wrong).toEqual([]);
    });

    // The list goes out of the window with its trigger, where it has more room than it needs, and comes back.
    for (const id of ['items', 'side']) {
      test(`${id}: it leaves the window with its trigger and is beside it, inside the window, when that comes back`, async ({ page }) => {
        await page.addStyleTag({ content: '[data-testid="popup-scroll-section"] { padding-block: 900px; }' });
        const { popup, trigger } = partsOf(page, id);
        await openAt(page, id);
        const start = await page.evaluate(() => window.scrollY);
        const view = await viewportOf(page);
        // over the page, away from the list
        await page.mouse.move(980, 20);
        const wheelTo = async (y: number) => {
          const by = Math.sign(y - await page.evaluate(() => window.scrollY)) * 100;
          for (let i = 0; i < 8; i++) {
            await page.mouse.wheel(0, by);
            await page.waitForTimeout(30);
          }
          await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
          await frames(page, 12);
        };
        for (const [where, by] of [['over the top', 800], ['under the bottom', -800]] as const) {
          await wheelTo(start + by);
          await expect(trigger).not.toBeInViewport();
          const [p, t] = [await boxOf(popup), await boxOf(trigger)];
          const left = misplaced(p, t, placeOf(id), view).filter((what) => !what.startsWith('out of'));
          if (id === 'side' && !reachesOut(p, t)) left.push('not at the near edge of its trigger');
          expect.soft(left, `its trigger is ${where} of the window`).toEqual([]);
          await wheelTo(start);
          expect.soft(await wrongAt(page, id), `its trigger is back from ${where} of the window`).toEqual([]);
        }
      });
    }
  });

  // A list that scrolls because the room is short has all its height again as soon as it fits: a filter leaves a few
  // rows, the window grows, its trigger scrolls to where the room is.
  for (const id of ['items', 'side']) {
    test(`${id}: it has all its height again when its rows or the room let it`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      const setRows = (rows: number) => page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail })); }, rows);
      const open = async () => {
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(popup).toHaveAttribute('data-state', 'entered');
        await focusIsInside(page);
        await frames(page, 6);
      };
      const place = id === 'side' ? 'placeRightStart' : 'placeBottomStart';
      const changes: [string, () => Promise<unknown>][] = [
        ['only six rows are left', () => setRows(6)],
        ['the window gets 420px taller', async () => {
          await page.setViewportSize({ width: 1000, height: 900 });
          await page.waitForFunction(() => window.innerHeight === 900);
        }],
        ['the page scrolls until its trigger has more room', () => placeTrigger(page, id, 440)],
      ];
      for (const [what, change] of changes) {
        await page.setViewportSize({ width: 1000, height: 480 });
        await page.waitForFunction(() => window.innerHeight === 480);
        await setRows(12);
        await placeTrigger(page, id);
        await open();
        expect(await wrongWhenLong(popup, trigger, place), `before ${what}`).toEqual([]);
        await scrollDown(scroll);
        await change();
        await frames(page, 6);
        const p = await boxOf(popup);
        expect.soft(misplaced(p, await boxOf(trigger), place, await viewportOf(page)), what).toEqual([]);
        expect.soft(await scroll.evaluate((el) => el.scrollHeight - el.clientHeight), `${what}: px of its list that do not show`).toBeLessThanOrEqual(1);
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
        await open();
        const fresh = await boxOf(popup);
        expect.soft([p.left, p.top, p.height].map(Math.round), `${what}: it is where a popup opened now goes`).toEqual([fresh.left, fresh.top, fresh.height].map(Math.round));
        await page.keyboard.press('Escape');
        await expect(popup).toHaveCount(0);
      }
    });
  }

  // its own limit was the smaller one of the two, and grew with the window
  test('items: it has all its height again when the window grows and with it its own limit of half the window', async ({ page }) => {
    await page.addStyleTag({ content: '[data-testid="scroll-items-popup"] { max-height: 50vh; }' });
    const { popup, trigger, scroll } = partsOf(page, 'items');
    await page.evaluate(() => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail: 12 })); });
    await placeTrigger(page, 'items');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(popup).toHaveAttribute('data-state', 'entered');
    await frames(page, 6);
    expect(await wrongWhenLong(popup, trigger, 'placeBottomStart'), 'as it opened').toEqual([]);
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.waitForFunction(() => window.innerHeight === 900);
    await frames(page, 6);
    expect.soft(misplaced(await boxOf(popup), await boxOf(trigger), 'placeBottomStart', await viewportOf(page))).toEqual([]);
    expect(await scroll.evaluate((el) => el.scrollHeight - el.clientHeight), 'px of its list that do not show').toBeLessThanOrEqual(1);
  });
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
    at: Record<string, number | string>;
    kind?: 'popup' | 'menu' | 'tooltip';
    place?: string;
    offset?: number;
    rows?: number;
    /** The text of its first row. */
    first?: string;
    /** A text in place of the links of a popup, or of the words of a tooltip. */
    text?: string;
    width?: number;
    maxWidth?: number;
    full?: 'wFull' | 'mobileWFull';
    matchWidth?: boolean;
    arrow?: boolean;
    limit?: { by: 'clampHeight' | 'style' | 'class'; max: number };
  };
  const barParts = (page: Page) => ({ trigger: page.getByTestId('beside-bar-trigger'), popup: page.getByTestId('beside-bar-popup') });
  const moveBar = async (page: Page, bar: Bar) => {
    await page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:bar', { detail })); }, bar);
    await frames(page);
  };
  /** Moves the bar, opens what it holds from the keyboard and waits until that has its place. */
  const openBar = async (page: Page, bar: Bar) => {
    const { trigger, popup } = barParts(page);
    await moveBar(page, bar);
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

  // A page scrolled by a little: WebKit moves a menu under a button in a fixed header by as much, so it lies over
  // the button. That was taken for a popup that has no room beside its trigger and is pushed into the window. Only
  // one on the left or right can be: above or below its trigger there always is a side with some room.
  test.describe('a long menu above or below a button in a fixed header or footer', () => {
    const MENUS: Bar[] = [
      { kind: 'menu', place: 'placeBottomStart', rows: 40, at: { left: 400, top: 14 } },
      { kind: 'menu', place: 'placeBottomStart', rows: 25, at: { left: 400, top: 100 } },
      { kind: 'menu', place: 'placeTopEnd', rows: 40, at: { left: 400, bottom: 14 } },
    ];
    const wrongAt = (page: Page, { place }: Bar) => {
      const { popup, trigger } = barParts(page);
      return wrongWhenLong(popup, trigger, place!);
    };

    test('it is beside its button, with the room there, on a page scrolled by a little, and stays there as that scrolls on', async ({ page }) => {
      await scrollPage(page, { width: 1000, height: 3000, x: 0, y: 0 });
      const wrong: string[] = [];
      for (const y of [10, 20, 40, 60, 100, 300]) {
        for (const bar of MENUS) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await openBar(page, bar);
          const name = `${bar.rows} rows, ${barName(bar)}, page scrolled by ${y}px`;
          wrong.push(...(await wrongAt(page, bar)).map((what) => `${name}: ${what}`));
          await page.evaluate((top) => window.scrollBy(0, top), y);
          await frames(page, 6);
          wrong.push(...(await wrongAt(page, bar)).map((what) => `${name}, then by as much again: ${what}`));
          await closeBar(page);
        }
      }
      expect(wrong).toEqual([]);
    });

    // no position the browser tries has room for it, not even the whole page
    test('it is beside its button, with the room there, also when it is longer than the page', async ({ page }) => {
      const wrong: string[] = [];
      for (const [rows, top, y] of [[40, 14, 60], [60, 100, 300]]) {
        await page.evaluate((to) => window.scrollTo(0, to), y);
        const bar: Bar = { kind: 'menu', place: 'placeBottomStart', rows, at: { left: 400, top } };
        await openBar(page, bar);
        const { list, whole } = await barParts(page).popup.locator('.vane-popup-scroll').evaluate((el) => ({ list: el.scrollHeight, whole: document.documentElement.scrollHeight }));
        expect(list, 'it is longer than the page').toBeGreaterThan(whole);
        wrong.push(...(await wrongAt(page, bar)).map((what) => `${rows} rows, ${barName(bar)}, page scrolled by ${y}px: ${what}`));
        await closeBar(page);
      }
      expect(wrong).toEqual([]);
    });
  });

  // Pushed into the window along its trigger, a long centred popup pointed its arrow at nothing, up to 138px beside it.
  test('the arrow of a long centred popup points at its trigger near the edges of the window', async ({ page }) => {
    const wrong: string[] = [];
    for (const [place, at] of [
      ['placeBottom', { left: 10, top: 60 }], ['placeBottom', { right: 8, top: 60 }],
      ['placeRight', { left: 400, top: 8 }], ['placeRight', { left: 400, bottom: 8 }],
    ] as [string, Record<string, number>][]) {
      const bar: Bar = { place, at, rows: 24, width: 416, arrow: true };
      const { popup, trigger } = await openBar(page, bar);
      const arrow = await boxOf(barParts(page).popup.locator('.vane-popup-arrow'));
      const [centre, from, to] = place === 'placeBottom'
        ? [(arrow.left + arrow.right) / 2, trigger.left, trigger.right]
        : [(arrow.top + arrow.bottom) / 2, trigger.top, trigger.bottom];
      const off = Math.max(from - centre, centre - to);
      if (off > 1) wrong.push(`${barName(bar)}: its arrow is ${Math.round(off)}px beside its trigger`);
      const view = await viewportOf(page);
      if (popup.left < -1 || popup.top < -1 || popup.right > view.width + 1 || popup.bottom > view.height + 1) wrong.push(`${barName(bar)}: out of the window`);
      await closeBar(page);
    }
    expect(wrong).toEqual([]);
  });

  // A menu is at least 128px wide. Placed for the 65px of its trigger, it ran out of the window.
  test('a long menu with matchWidth on a trigger narrower than a menu is level with it and inside the window', async ({ page }) => {
    const view = await viewportOf(page);
    const wrong: string[] = [];
    for (const [place, at] of [
      ['placeBottomStart', { right: 8, top: 60 }], ['placeBottomEnd', { right: 8, top: 60 }], ['placeBottomEnd', { left: 400, top: 60 }],
    ] as [string, Record<string, number>][]) {
      const bar: Bar = { kind: 'menu', place, at, rows: 40, matchWidth: true };
      const { popup, trigger } = await openBar(page, bar);
      expect(popup.width, 'it is wider than its trigger').toBeGreaterThan(trigger.width + 20);
      const apart = popup.right - trigger.right;
      if (Math.abs(apart) > 1) wrong.push(`${barName(bar)}: their right edges are ${Math.round(apart)}px apart`);
      wrong.push(...misplaced(popup, trigger, place, view).map((what) => `${barName(bar)}: ${what}`));
      await closeBar(page);
    }
    expect(wrong).toEqual([]);
  });

  // A wide table, a board, a bar of filters on a phone: the browsers work out how wide a popup tied to its trigger may
  // be from where that was before anything scrolled (Firefox), or when the popup opened. A long menu was then as narrow
  // as a menu can be, with its labels on three lines, or got narrower as the box scrolled under it.
  test.describe('a long menu on a button that is scrolled into view sideways', () => {
    const DESKTOP = { width: 1000, height: 480 };
    const PHONE = { width: 375, height: 667 };
    const LABEL = 'Invoices that are due this week';
    // longer than the window is wide, so every browser wraps it
    const PARAGRAPH = Array(6).fill(LABEL).join(', ');
    /** The bar as a box that scrolls sideways, its button in the middle of what it holds. */
    const IN_A_BOX = { position: 'static', overflowX: 'auto', display: 'grid', gridTemplateColumns: '1500px 1500px', justifyItems: 'end' };
    /** The bar as a part of a page that scrolls sideways. */
    const IN_THE_PAGE = { position: 'static', width: 'max-content', marginInlineStart: 1400 };

    /** Scrolls the box and the page until the button is there on the screen. */
    const scrollButtonTo = async (page: Page, left: number) => {
      const { trigger } = barParts(page);
      await trigger.evaluate((el, to) => {
        el.parentElement!.scrollLeft += el.getBoundingClientRect().left - to;
        const box = el.getBoundingClientRect();
        window.scrollBy(box.left - to, box.top - 60);
      }, left);
      await frames(page, 6);
      expect(Math.abs((await boxOf(trigger)).left - left), 'px the button is off').toBeLessThanOrEqual(1);
    };
    const openAt = async (page: Page, bar: Bar, left: number) => {
      await moveBar(page, bar);
      await scrollButtonTo(page, left);
      await openBar(page, bar);
      const items = barParts(page).popup.locator('.vane-menu-item');
      return { width: (await boxOf(barParts(page).popup)).width, first: (await boxOf(items.nth(0))).height, line: (await boxOf(items.nth(1))).height };
    };
    const wrongPlace = async (page: Page, place: string) =>
      misplaced(await boxOf(barParts(page).popup), await boxOf(barParts(page).trigger), place, await viewportOf(page));

    /** Where the button is, and the text of the first row, which is the longest. */
    type Spot = [place: string, left: number, first?: string];
    const OPENED: [where: string, view: typeof PHONE, page: Partial<Parameters<typeof scrollPage>[1]>, at: Bar['at'], spots: Spot[]][] = [
      ['in a wide table on a desktop', DESKTOP, {}, IN_A_BOX, [
        ['placeBottomStart', 400], ['placeBottom', 400], ['placeRightStart', 400], ['placeBottomStart', 400, PARAGRAPH], ['placeBottomEnd', 400, PARAGRAPH],
      ]],
      ['in a bar of filters on a phone', PHONE, {}, IN_A_BOX, [['placeBottomStart', 20], ['placeBottom', 150]]],
      ['on a page wider than the window', DESKTOP, { width: 3000 }, IN_THE_PAGE, [['placeBottomStart', 400]]],
      ['in a wide table on a right-to-left page', DESKTOP, { dir: 'rtl' }, IN_A_BOX, [['placeBottomEnd', 400]]],
    ];
    for (const [where, viewport, size, at, spots] of OPENED) {
      test.describe(where, () => {
        test.use({ viewport });

        test('it is as wide as a short one there, with its labels on as many lines', async ({ page }) => {
          await scrollPage(page, { width: viewport.width, x: 0, y: 0, ...size });
          const wrong: string[] = [];
          for (const [place, left, first = LABEL] of spots) {
            const bar: Bar = { kind: 'menu', place, at, first };
            const short = await openAt(page, { ...bar, rows: 3 }, left);
            if (first === LABEL) expect(short.first, 'a short menu has its label on one line').toBeCloseTo(short.line, 0);
            await closeBar(page);
            const long = await openAt(page, { ...bar, rows: 40 }, left);
            const name = `${place}, button at ${left}px, ${first === LABEL ? 'a label' : 'a paragraph'}`;
            if (Math.abs(long.width - short.width) > 1) wrong.push(`${name}: ${Math.round(long.width)}px wide, not ${Math.round(short.width)}px`);
            if (Math.abs(long.first - short.first) > 1) wrong.push(`${name}: its first row is ${Math.round(long.first)}px tall, not ${Math.round(short.first)}px`);
            wrong.push(...(await wrongPlace(page, place)).map((what) => `${name}: ${what}`));
            await closeBar(page);
          }
          expect(wrong).toEqual([]);
        });
      });
    }

    // there and back; at some of the stops it has room only at the other edge of its button, or on its other side
    const SCROLLED: [where: string, view: typeof PHONE, width: number, at: Bar['at'], first: string, stops: [place: string, ...lefts: number[]][]][] = [
      ['a bar of filters on a phone', PHONE, 375, IN_A_BOX, LABEL, [['placeBottomStart', 20, 150, 290, 20], ['placeBottom', 150, 20, 290, 150], ['placeBottomEnd', 290, 150, 20, 290]]],
      ['a wide table on a desktop', DESKTOP, 1000, IN_A_BOX, LABEL, [['placeRightStart', 100, 640, 900, 100], ['placeLeftStart', 900, 280, 100, 900]]],
      ['a wide table on a desktop, with a paragraph in the menu', DESKTOP, 1000, IN_A_BOX, PARAGRAPH, [['placeBottomStart', 400, 500, 700, 400], ['placeRightStart', 400, 700, 400]]],
      ['a page wider than the window', DESKTOP, 3000, IN_THE_PAGE, LABEL, [['placeBottomStart', 700, 900, 400, 700]]],
    ];
    for (const [where, viewport, width, at, first, stops] of SCROLLED) {
      test.describe(where, () => {
        test.use({ viewport });

        test('it keeps its width beside its button, inside the window, as that scrolls sideways', async ({ page }) => {
          await scrollPage(page, { width, x: 0, y: 0 });
          const wrong: string[] = [];
          for (const [place, start, ...rest] of stops) {
            const opened = await openAt(page, { kind: 'menu', place, at, first, rows: 40 }, start);
            for (const left of rest) {
              await scrollButtonTo(page, left);
              const popup = await boxOf(barParts(page).popup);
              const name = `${place}, button from ${start} to ${left}px`;
              if (Math.abs(popup.width - opened.width) > 1) wrong.push(`${name}: ${Math.round(popup.width)}px wide, not ${Math.round(opened.width)}px`);
              wrong.push(...(await wrongPlace(page, place)).map((what) => `${name}: ${what}`));
            }
            await closeBar(page);
          }
          expect(wrong).toEqual([]);
        });
      });
    }

    // On the left or right of its button a menu cannot keep its width everywhere: it lay over the button, which nobody
    // could see or press then, where neither side had that much room.
    test.describe('beside it, where neither side has room for the width it had', () => {
      /** What is wrong with a menu that was this wide when it opened, in words: it is beside its button with the room
       *  there, over no part of it, and as wide as it was, or as the roomier side where neither has room for that. */
      const wrongWidth = async (page: Page, place: string, opened: number) => {
        const { popup, trigger } = barParts(page);
        const wrong = await wrongWhenLong(popup, trigger, place);
        const [p, t, view] = [await boxOf(popup), await boxOf(trigger), await viewportOf(page)];
        const width = Math.min(opened, Math.max(t.left, view.width - t.right) - 4);
        if (Math.abs(p.width - width) > 1) wrong.push(`${Math.round(p.width)}px wide, not ${Math.round(width)}px`);
        const cut = await popup.locator('.vane-popup-scroll').evaluate((el) => el.scrollWidth - el.clientWidth);
        if (cut > 1) wrong.push(`${cut}px of its rows do not show`);
        return wrong;
      };
      const roomBeside = async (page: Page) => {
        const [t, view] = [await boxOf(barParts(page).trigger), await viewportOf(page)];
        return Math.max(t.left, view.width - t.right) - 4;
      };
      const softly = expect.configure({ soft: true, timeout: 2000 });

      test.describe('on a phone', () => {
        test.use({ viewport: PHONE });

        test('it is as wide as the roomier side as its button scrolls there, and as wide as before when that scrolls back', async ({ page }) => {
          await scrollPage(page, { width: PHONE.width, x: 0, y: 0 });
          // (no stop has less than half the screen on its roomier side: a menu is that wide at least with calc-size(), in Chromium)
          // A label shows whole beside its button as the menu opens. How many of the stops have less room than that is up to
          // the font, so a paragraph goes there too: it fills the room beside its button in any font, and three stops
          // have less than that and one has more.
          for (const [first, place, start, ...rest] of [
            [LABEL, 'placeRightStart', 20, 100, 200, 290, 120, 20], [LABEL, 'placeLeftStart', 290, 200, 100, 20, 185, 290],
            [PARAGRAPH, 'placeRightStart', 60, 100, 200, 290, 120, 60], [PARAGRAPH, 'placeLeftStart', 250, 200, 100, 20, 185, 250],
          ] as const) {
            const name = `${first === LABEL ? 'a label' : 'a paragraph'}, ${place}`;
            const { width } = await openAt(page, { kind: 'menu', place, at: IN_A_BOX, first, rows: 40 }, start);
            const rooms: number[] = [];
            for (const left of rest) {
              await scrollButtonTo(page, left);
              rooms.push(await roomBeside(page));
              await softly.poll(() => wrongWidth(page, place, width), `${name}, button from ${start} to ${left}px`).toEqual([]);
            }
            if (first === PARAGRAPH) {
              expect(rooms.filter((room) => room < width - 20), `${name}: the stops where neither side has room for its width`).toHaveLength(3);
              expect(rooms.filter((room) => room > width + 20), `${name}: the stops with more room than its width`).toHaveLength(1);
            }
            await closeBar(page);
          }
          // a width of the app's own stays, over the button
          const own: Bar = { kind: 'menu', place: 'placeRightStart', at: IN_A_BOX, rows: 40, width: 262 };
          await openAt(page, own, 20);
          await scrollButtonTo(page, 100);
          await softly.poll(async () => {
            const { left, right, width } = await boxOf(barParts(page).popup);
            return { width: Math.round(width), inside: left >= -1 && right <= PHONE.width + 1 };
          }, 'one with a width of its own').toEqual({ width: 262, inside: true });
        });
      });

      test('it is as wide as the roomier side in a window that got narrower, and as wide as before when that is wide again', async ({ page }) => {
        // more than the room in the window of 600px holds on one line, whatever the font
        const first = Array(3).fill(LABEL).join(', ');
        // on a page that runs right to left the button keeps its distance to the right edge of the window
        for (const [dir, place, fromEdge] of [['ltr', 'placeRightStart', 100], ['ltr', 'placeLeftStart', 100], ['rtl', 'placeLeftStart', 100]] as const) {
          await page.setViewportSize(DESKTOP);
          await scrollPage(page, { width: 3000, dir, x: 0, y: 0 });
          const { width } = await openAt(page, { kind: 'menu', place, at: IN_THE_PAGE, first, rows: 40 }, dir === 'ltr' ? fromEdge : 1000 - 65 - fromEdge);
          for (const window of [600, 420, 1000]) {
            await page.setViewportSize({ ...DESKTOP, width: window });
            await softly.poll(() => wrongWidth(page, place, width), `${place} on a page in ${dir}, window ${window}px wide`).toEqual([]);
            if (window < 1000) expect(await roomBeside(page), 'neither side has room for its width').toBeLessThan(width - 20);
          }
          await closeBar(page);
        }
      });
    });
  });

  // With `wFull` a popup is as wide as the place the browser has for it, up to the edge of the window. A long one,
  // tied to its button by the script, was as wide as the window instead: it lay over a button that it was beside.
  test.describe('a long popup with `wFull`', () => {
    // there is more room on the left of the button: one that was asked for on the right stays there, as a short one does
    const at = { left: 600, top: 220 };
    const FULL: [what: string, bars: Bar[]][] = [
      ['below its button', [{ place: 'placeBottomStart', full: 'wFull', at }]],
      ['beside its button', [{ place: 'placeRightStart', full: 'wFull', at }]],
      ['with a max-width of its own, less than the room there or more', [300, 700].map((maxWidth) => ({ place: 'placeRightStart', full: 'wFull', maxWidth, at }))],
    ];
    /** `turns`: there is less room at the edge or on the side that was asked for than a menu needs, so it goes to the
     *  other one, and takes the room there. */
    const asWideAsAShortOne = (what: string, bars: Bar[], { turns, dir }: { turns?: boolean; dir?: 'rtl' } = {}) =>
      test(`${what}: it takes the width that a short one takes there`, async ({ page }) => {
        const view = await viewportOf(page);
        if (dir) await scrollPage(page, { width: view.width, dir, x: 0, y: 0 });
        for (const bar of bars) {
          const name = `${barName(bar)}${bar.maxWidth ? `, max-width ${bar.maxWidth}px` : ''}${bar.offset === undefined ? '' : `, offset ${bar.offset}px`}`;
          const { popup: short, trigger: button } = await openBar(page, { ...bar, rows: 3 });
          const most = await barParts(page).popup.evaluate((el) => parseFloat(getComputedStyle(el).maxWidth));
          const toTheLeft = /^placeLeft|End$/.test(bar.place!) !== !!turns;
          expect(Math.abs(short.width - Math.min(toTheLeft ? short.right : view.width - short.left, most)), `${name}: px the short one is from all the width it may have`).toBeLessThanOrEqual(1);
          // (beside its button the browsers let a short one take the 4px between them as well)
          const from = bar.place === 'placeRightStart' && !turns ? Math.max(short.left, button.right + 4) : short.left;
          await closeBar(page);
          await openBar(page, { ...bar, rows: 40 });
          const { popup, trigger } = barParts(page);
          await expect.configure({ soft: true, timeout: 2000 }).poll(async () => {
            const wrong = await wrongWhenLong(popup, trigger, bar.place!, { offset: bar.offset });
            const { left, right } = await boxOf(popup);
            if (Math.abs(left - from) > 1 || Math.abs(right - short.right) > 1) wrong.push(`from ${Math.round(left)} to ${Math.round(right)}px, not from ${Math.round(from)} to ${Math.round(short.right)}px`);
            return wrong;
          }, name).toEqual([]);
          await closeBar(page);
        }
      });
    for (const [what, bars] of FULL) asWideAsAShortOne(what, bars);

    // A menu at the edge of the window was as narrow as a menu can be: a menu button in the header of a phone is there.
    const atLeft: Bar = { kind: 'menu', place: 'placeBottomEnd', full: 'wFull', at: { left: 10, top: 220 } };
    const atRight: Bar = { ...atLeft, place: 'placeBottomStart', at: { right: 10, top: 220 } };
    asWideAsAShortOne('a menu with too little room at the edge that was asked for', [atLeft, atRight], { turns: true });
    asWideAsAShortOne('a menu with too little room at the edge that was asked for, on a page that runs right to left', [atLeft, atRight], { turns: true, dir: 'rtl' });
    // (a short one goes to the other side only where all its width and its distance to the button fit there)
    asWideAsAShortOne('a menu with too little room on the side that was asked for', [{ offset: 0 }, { maxWidth: 300 }]
      .map((own) => ({ kind: 'menu', place: 'placeRightStart', full: 'wFull', at: { right: 100, top: 220 }, ...own })), { turns: true });

    // (nothing about its width is kept from when it opened: only one that is as wide as its content keeps a width)
    test('it gets wider and narrower with the window while it is open, as a short one does', async ({ page }) => {
      const { popup, trigger } = barParts(page);
      const windows = [1000, 1200, 800];
      const bar: Bar = { place: 'placeBottomStart', full: 'wFull', at };
      const shortOnes: Box[] = [];
      for (const rows of [3, 40]) {
        await page.setViewportSize({ width: windows[0], height: 480 });
        await openBar(page, { ...bar, rows });
        for (const [i, width] of windows.entries()) {
          await page.setViewportSize({ width, height: 480 });
          const view = await viewportOf(page);
          if (rows === 3) {
            await expect.poll(async () => {
              const [p, t] = [await boxOf(popup), await boxOf(trigger)];
              return Math.max(Math.abs(p.left - t.left), Math.abs(p.right - view.width));
            }, `window ${width}px wide: px the short one is from reaching from its button to the edge of the window`).toBeLessThanOrEqual(1);
            shortOnes.push(await boxOf(popup));
          } else {
            await expect.configure({ soft: true, timeout: 2000 }).poll(async () => {
              const wrong = await wrongWhenLong(popup, trigger, bar.place!);
              const [{ left, right }, short] = [await boxOf(popup), shortOnes[i]];
              if (Math.abs(left - short.left) > 1 || Math.abs(right - short.right) > 1) wrong.push(`from ${Math.round(left)} to ${Math.round(right)}px, not from ${Math.round(short.left)} to ${Math.round(short.right)}px`);
              return wrong;
            }, `window ${width}px wide`).toEqual([]);
          }
        }
        await closeBar(page);
      }
    });

    test.describe('on a phone', () => {
      test.use({ viewport: { width: 375, height: 667 } });

      asWideAsAShortOne('a menu with `mobileWFull`', [{ kind: 'menu', place: 'placeBottomStart', full: 'mobileWFull', at: { left: 120, top: 310 } }]);
      asWideAsAShortOne('a menu with `mobileWFull` near the right edge', [{ kind: 'menu', place: 'placeBottomStart', full: 'mobileWFull', at: { right: 4, top: 300 } }], { turns: true });
    });
  });

  // A bar of filters that scrolls sideways on a phone: a menu went off the screen with a trigger that its edge cuts.
  test.describe('on a phone, a long menu whose trigger is half cut by the edge of the screen', () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test('it is inside the screen', async ({ page }) => {
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const at of [{ left: 343, top: 60 }, { left: -33, top: 60 }]) {
        for (const place of ['placeBottomStart', 'placeBottom', 'placeBottomEnd']) {
          const bar: Bar = { kind: 'menu', place, at, rows: 40 };
          const { popup, trigger } = await openBar(page, bar);
          expect(trigger.left < 0 || trigger.right > view.width, 'the edge of the screen cuts its trigger').toBe(true);
          wrong.push(...misplaced(popup, trigger, place, view).map((what) => `${barName(bar)}: ${what}`));
          await closeBar(page);
        }
      }
      expect(wrong).toEqual([]);
    });
  });

  // A long list on the left or right of its trigger hangs from its trigger's top edge or stands on its bottom edge,
  // with the room there: it never fills the window over its trigger's other side.
  test.describe('a long menu on the left or right of a button', () => {
    const PLACES = ['placeRightStart', 'placeRightEnd', 'placeLeftStart', 'placeLeftEnd'];
    // the bar as a part of the page, which scrolls with it
    const IN_PAGE = { position: 'static', width: 'max-content', marginLeft: 400 };
    const scrollButtonTo = async (page: Page, top: number) => {
      await barParts(page).trigger.evaluate((el, to) => window.scrollBy(0, el.getBoundingClientRect().top - to), top);
      await frames(page, 6);
    };
    const wrongAt = (page: Page, place: string) => {
      const { popup, trigger } = barParts(page);
      return wrongWhenLong(popup, trigger, place);
    };

    for (const where of ['in the fixed box', 'in the page instead'] as const) {
      test(`${where}: it hangs from the button's top edge or stands on its bottom edge, on a scrolled page`, async ({ page }) => {
        await scrollPage(page, { width: 1000, height: 3000, x: 0, y: 300 });
        const wrong: string[] = [];
        for (const place of PLACES) {
          for (const top of [60, 380]) {
            const bar: Bar = { kind: 'menu', rows: 40, place, at: where === 'in the page instead' ? IN_PAGE : { left: 400, top } };
            await moveBar(page, bar);
            if (where === 'in the page instead') await scrollButtonTo(page, top);
            await openBar(page, bar);
            expect(await page.evaluate(() => window.scrollY), 'the page is scrolled').toBeGreaterThan(50);
            wrong.push(...(await wrongAt(page, place)).map((what) => `${place}, button at ${top}px: ${what}`));
            // and stays there as the page scrolls
            await page.evaluate(() => window.scrollBy(0, 30));
            await frames(page, 6);
            wrong.push(...(await wrongAt(page, place)).map((what) => `${place}, button at ${top}px, then the page scrolled by 30px: ${what}`));
            await closeBar(page);
          }
        }
        expect(wrong).toEqual([]);
      });
    }

    test('it keeps its gap and its edge as the page jumps', async ({ page }) => {
      await scrollPage(page, { width: 1000, height: 3000, x: 0, y: 300 });
      const wrong: string[] = [];
      for (const place of ['placeLeftEnd', 'placeLeftStart']) {
        const bar: Bar = { kind: 'menu', rows: 40, place, at: IN_PAGE };
        await moveBar(page, bar);
        await scrollButtonTo(page, 270);
        await openBar(page, bar);
        for (const top of [270, 40, 340, 10, 440, 270]) {
          await scrollButtonTo(page, top);
          wrong.push(...(await wrongAt(page, place)).map((what) => `${place}, button at ${top}px: ${what}`));
        }
        await closeBar(page);
      }
      expect(wrong).toEqual([]);
    });

    test('it goes out of the window with its button, and comes back with it', async ({ page }) => {
      await page.addStyleTag({ content: '[data-testid="popup-beside-section"] { padding-top: 900px; }' });
      await scrollPage(page, { width: 1000, height: 4000, x: 0, y: 900 });
      const { trigger, popup } = barParts(page);
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const place of ['placeRightStart', 'placeLeftEnd']) {
        const bar: Bar = { kind: 'menu', rows: 40, place, at: IN_PAGE };
        await moveBar(page, bar);
        await scrollButtonTo(page, 270);
        await openBar(page, bar);
        for (const top of [-400, 900]) {
          await scrollButtonTo(page, top);
          await expect(trigger).not.toBeInViewport();
          const [p, t] = [await boxOf(popup), await boxOf(trigger)];
          const left = misplaced(p, t, place, view).filter((what) => !what.startsWith('out of'));
          if (!reachesOut(p, t)) left.push('not at the near edge of its trigger');
          wrong.push(...left.map((what) => `${place}, button at ${top}px: ${what}`));
          await scrollButtonTo(page, 270);
          wrong.push(...(await wrongAt(page, place)).map((what) => `${place}, button back from ${top}px: ${what}`));
        }
        await closeBar(page);
      }
      expect(wrong).toEqual([]);
    });

    test('a submenu taller than the window hangs from its item, with the room there', async ({ page }) => {
      const { trigger, popup } = await openSubmenu(page, 'long');
      expect.soft(await wrongWhenLong(popup, trigger, 'placeRightStart'), 'as it opened').toEqual([]);
      for (const by of [40, -70]) {
        await page.evaluate((top) => window.scrollBy(0, top), by);
        await frames(page, 6);
        expect.soft(await wrongWhenLong(popup, trigger, 'placeRightStart'), `the page scrolled by ${by}px`).toEqual([]);
      }
    });
  });

  /** The check Popup.tsx makes is answered as in a browser without anchor positioning (before Safari 26 and
   *  Firefox 147), and so are the ones of the stylesheet: the script places every popup. Safari before 26 does not
   *  read `justify-self` and `align-self` on a box between two insets either. (Not like Safari 18.3 and older: their
   *  `fit-content` is as wide as the window lets it be, not as the insets do.) */
  const withoutAnchorPositioning = async (page: Page, testPage: string) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS) as (...args: string[]) => boolean;
      CSS.supports = (...args: string[]) => !/position-area/.test(args[0]) && supports(...args);
    });
    let checks = 0;
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\(anchor-name:/g, () => { checks++; return '(no-anchor-name:'; });
      await route.fulfill({ response, body: `${body}\n.vane-popup { justify-self: auto !important; align-self: auto !important; }` });
    });
    await page.goto(testPage);
    expect(checks, 'the checks of the stylesheet').toBeGreaterThan(0);
    await page.waitForSelector('[data-testid="popup-beside-section"]', { state: 'attached' });
    const { popup } = await openBar(page, { place: 'placeBottomStart', at: { left: 400, top: 60 } });
    expect(popup.height).toBeGreaterThan(50);
    expect(await barParts(page).popup.evaluate((el) => el.style.getPropertyValue('position-area')), 'the script places it').toBe('');
    await closeBar(page);
  };

  // On a phone a popup beside its trigger often has room on neither side. The browsers push it into the window,
  // on the side asked for and level with its trigger, over the trigger. On a scrolled page the library took such
  // a popup for a shifted one, and where the script places it, it ran off the side of the screen.
  test.describe('with room for it on neither side of the trigger', () => {
    const WIDTH = 262;
    const PLACES = ['Right', 'Left'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
    // the trigger is 65px wide and 32px tall; at the bottom and at the top the popup is pushed up or down too
    const SPOTS: Record<string, number>[] = [{ left: 94, top: 200 }, { left: 140, top: 200 }, { left: 94, bottom: 8 }, { left: 140, top: 8 }];
    const expectPushedIn = async (page: Page, { scrollTo, spots = SPOTS }: { scrollTo?: [number, number]; spots?: typeof SPOTS } = {}) => {
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const at of spots) {
        for (const place of PLACES) {
          const bar: Bar = { place, at, width: WIDTH };
          let { popup, trigger } = await openBar(page, bar);
          if (scrollTo) {
            // open while the page scrolls under it
            await page.evaluate(([x, y]) => window.scrollTo(x, y), scrollTo);
            await frames(page, 6);
            [popup, trigger] = [await boxOf(barParts(page).popup), await boxOf(barParts(page).trigger)];
          }
          expect(Math.max(trigger.left, view.width - trigger.right), 'it has room on neither side').toBeLessThan(WIDTH);
          const left = place.startsWith('placeLeft') ? 0 : view.width - WIDTH;
          const level = place.endsWith('Start') ? trigger.top : place.endsWith('End') ? trigger.bottom - popup.height : (trigger.top + trigger.bottom - popup.height) / 2;
          const top = Math.max(0, Math.min(level, view.height - popup.height));
          if (Math.abs(popup.left - left) > 1 || Math.abs(popup.top - top) > 1) {
            wrong.push(`${barName(bar)}: at ${Math.round(popup.left)}, ${Math.round(popup.top)}, not ${left}, ${Math.round(top)}`);
          }
          await closeBar(page);
          if (scrollTo) await page.evaluate(() => window.scrollTo(0, 0));
        }
      }
      expect(wrong).toEqual([]);
    };

    test.describe('on a phone', () => {
      test.use({ viewport: { width: 375, height: 500 } });

      for (const [where, size] of [
        ['that is not scrolled', { width: 375, x: 0, y: 0 }],
        ['a little taller than the window and scrolled to its end', { width: 375, height: 510, x: 0, y: 10 }],
        ['scrolled down by 300px', { width: 375, x: 0, y: 300 }],
        ['a little wider than the window and scrolled to its end', { width: 385, x: 10, y: 0 }],
        ['a little wider than the window and scrolled down and to its end', { width: 385, x: 10, y: 300 }],
      ] as [string, Parameters<typeof scrollPage>[1]][]) {
        test(`a popup beside its trigger is pushed into the window on a page ${where}`, async ({ page, browserName }) => {
          await scrollPage(page, size);
          // WebKit 26 gives it the room of the whole page downwards: at the bottom of the window it runs out of
          // it on a page that is not scrolled, where no script looks at its place
          const spots = browserName === 'webkit' && !size.x && !size.y ? SPOTS.filter((at) => !('bottom' in at)) : SPOTS;
          await expectPushedIn(page, { spots });
        });
      }

      for (const [where, x, y] of [['down by 300px', 0, 300], ['sideways by 10px', 10, 0]] as const) {
        test(`a popup beside its trigger stays pushed into the window as the page scrolls ${where}`, async ({ page }) => {
          await scrollPage(page, { width: 385, x: 0, y: 0 });
          await expectPushedIn(page, { scrollTo: [x, y] });
        });
      }

      test('a popup beside its trigger is pushed into the window without anchor positioning', async ({ page, testPage }) => {
        await withoutAnchorPositioning(page, testPage);
        await expectPushedIn(page);
      });

      test('a submenu of a menu in the middle of a phone stays inside the window, level with its item', async ({ page }) => {
        // its menu starts 120px from the left edge, so neither side has room for the submenu
        await page.addStyleTag({ content: '[data-testid="popup-beside-section"] { padding-left: 120px; } [data-testid="beside-short-submenu"] { width: 200px; }' });
        const { trigger, popup } = await openSubmenu(page, 'short');
        const view = await viewportOf(page);
        for (const by of [0, -50, 30]) {
          await page.evaluate((top) => window.scrollBy(0, top), by);
          await frames(page, 6);
          const [p, t] = [await boxOf(popup), await boxOf(trigger)];
          expect(Math.max(t.left, view.width - t.right), 'it has room on neither side').toBeLessThan(p.width);
          expect.soft({ inside: p.left >= -1 && p.right <= view.width + 1, level: Math.abs(p.top - t.top) <= 1, box: [p.left, p.right].map(Math.round) }, `the page scrolled by ${by}px`)
            .toEqual({ inside: true, level: true, box: [view.width - 200, view.width] });
        }
      });
    });
  });

  // Where the script gives a popup a place on the screen, one on the left or right of its button lay over it when its
  // words did not fit beside it on one line: a hover card on a phone covered the button it belongs to.
  test.describe('a popup beside its button, placed on the screen by the script', () => {
    const LABEL = 'Invoices that are due this week';
    /** More than the window holds on one line, in any font. */
    const TEXT = Array(5).fill(LABEL).join(', ');
    const LONG_TEXT = Array(12).fill(LABEL).join(', ');
    const softly = expect.configure({ soft: true, timeout: 2000 });

    /** What is wrong with the popup, in words: it is beside its button with its gap, over no part of it, as wide as
     *  its content (`content` px) or as the roomier side where that is less, and all its words show. */
    const wrongBeside = async (page: Page, { place, rows = 3 }: Bar, content = Infinity) => {
      const { popup, trigger } = barParts(page);
      const [p, t, view] = [await boxOf(popup), await boxOf(trigger), await viewportOf(page)];
      const wrong = rows > 20 ? await wrongWhenLong(popup, trigger, place!) : misplaced(p, t, place!, view);
      const width = Math.min(content, Math.max(t.left, view.width - t.right) - 4);
      if (Math.abs(p.width - width) > 1) wrong.push(`${Math.round(p.width)}px wide, not ${Math.round(width)}px`);
      const [across, down] = await popup.locator('.vane-popup-scroll').evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
      if (across > 1 || (rows <= 20 && down > 1)) wrong.push(`${across}px across and ${down}px down do not show`);
      return wrong;
    };

    const WINDOWS: [where: string, view: { width: number; height: number }, text: string][] = [
      ['on a phone', { width: 375, height: 667 }, TEXT],
      ['on a desktop', { width: 1000, height: 480 }, LONG_TEXT],
    ];
    for (const [where, viewport, text] of WINDOWS) {
      test.describe(where, () => {
        test.use({ viewport });

        test('it is as wide as the room there, without anchor positioning', async ({ page, testPage }) => {
          await withoutAnchorPositioning(page, testPage);
          const bars: Bar[] = [
            // a card with a text, also asked for on the side with less room
            { place: 'placeRight', text, at: { left: 16, top: 200 } }, { place: 'placeLeft', text, at: { right: 16, top: 200 } },
            { place: 'placeLeftStart', text, at: { left: 60, top: 200 } }, { place: 'placeRightEnd', text, at: { right: 60, top: 200 } },
            // a menu with a long label, as a submenu may have, short and long
            { kind: 'menu', place: 'placeRightStart', first: text, at: { left: 60, top: 200 } },
            { kind: 'menu', place: 'placeRightStart', first: text, rows: 40, at: { left: 60, top: 200 } },
          ];
          // (on a desktop a tooltip does not get as wide as the room)
          if (viewport.width < 500) bars.push({ kind: 'tooltip', place: 'placeRight', text, at: { left: 60, top: 200 } }, { kind: 'tooltip', place: 'placeLeft', text, at: { right: 60, top: 200 } });
          for (const bar of bars) {
            await openBar(page, bar);
            await softly.poll(() => wrongBeside(page, bar), `${barName(bar)}, ${bar.rows ?? 3} rows`).toEqual([]);
            await closeBar(page);
          }
          // one below its button takes all the width it may have, whatever room there is beside the button
          await openBar(page, { place: 'placeBottomStart', text, at: { right: 60, top: 200 } });
          const { width, most } = await barParts(page).popup.evaluate((el) => ({ width: el.getBoundingClientRect().width, most: parseFloat(getComputedStyle(el).maxWidth) }));
          expect.soft(Math.abs(width - most), 'px one below its button is from all the width it may have').toBeLessThanOrEqual(1);
        });
      });
    }

    test('one with few words is as wide as those, at its gap from the button, without anchor positioning', async ({ page, testPage }) => {
      await withoutAnchorPositioning(page, testPage);
      for (const dir of ['ltr', 'rtl'] as const) {
        await scrollPage(page, { width: 1000, dir, x: 0, y: 0 });
        for (const [place, at] of [['placeRight', { left: 60, top: 200 }], ['placeLeft', { right: 60, top: 200 }], ['placeLeftStart', { left: 60, top: 200 }]] as const) {
          // as wide as one below its button
          const { width } = (await openBar(page, { place: 'placeBottomStart', text: LABEL, at })).popup;
          await closeBar(page);
          const bar: Bar = { place, text: LABEL, at };
          await openBar(page, bar);
          await softly.poll(() => wrongBeside(page, bar, width), `${barName(bar)}, on a page in ${dir}`).toEqual([]);
          await closeBar(page);
        }
      }
    });

    test('it gets narrower and wider with the room there while it is open, without anchor positioning', async ({ page, testPage }) => {
      await withoutAnchorPositioning(page, testPage);
      const { popup, trigger } = barParts(page);
      const [portrait, landscape, desktop] = [{ width: 375, height: 667 }, { width: 667, height: 375 }, { width: 1000, height: 480 }];
      // a phone that is turned, and turned back: its text is longer than the room in both
      for (const [place, at] of [['placeRight', { left: 16, top: 160 }], ['placeLeft', { right: 16, top: 160 }]] as const) {
        const bar: Bar = { place, at, text: LONG_TEXT.slice(0, 200) };
        await page.setViewportSize(portrait);
        await openBar(page, bar);
        for (const view of [landscape, portrait]) {
          await page.setViewportSize(view);
          await softly.poll(() => wrongBeside(page, bar), `${place}, turned to ${view.width}x${view.height}`).toEqual([]);
        }
        await closeBar(page);
      }
      // a text on one line, in a window that gets too narrow for that and is wide again
      const bar: Bar = { place: 'placeRight', at: { left: 16, top: 160 }, text: `${LABEL}, ${LABEL}` };
      await page.setViewportSize(desktop);
      const { width } = (await openBar(page, bar)).popup;
      const { right } = await boxOf(trigger);
      expect(await popup.locator('p').evaluate((el) => el.getClientRects().length && el.scrollHeight / parseFloat(getComputedStyle(el).lineHeight)), 'lines of its text').toBeLessThan(1.5);
      for (const room of [0.7 * width, 0.5 * width, desktop.width]) {
        await page.setViewportSize({ ...desktop, width: Math.min(desktop.width, Math.round(right + 4 + room)) });
        await softly.poll(() => wrongBeside(page, bar, width), `room for ${Math.round(100 * room / width)}% of its width`).toEqual([]);
      }
    });

    // WebKit puts a popup on a button in a fixed box in the wrong place there, and the script takes over
    test.describe('on a phone, on a scrolled page', () => {
      test.use({ viewport: { width: 375, height: 667 } });

      test('it is as wide as the room there on a button in a fixed box', async ({ page }) => {
        await scrollPage(page, { width: 375, x: 0, y: 300 });
        for (const bar of [
          { place: 'placeLeftStart', text: TEXT, at: { right: 16, top: 200 } }, { place: 'placeRight', text: TEXT, at: { left: 16, top: 200 } },
          { kind: 'menu', place: 'placeLeftStart', first: TEXT, at: { right: 60, top: 200 } },
        ] as Bar[]) {
          await openBar(page, bar);
          await softly.poll(() => wrongBeside(page, bar), barName(bar)).toEqual([]);
          await closeBar(page);
        }
      });
    });
  });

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

      // the same script places every popup in a browser without anchor positioning
      test(`a long ${kind} is as tall as its limit or the room beside its trigger, whichever is less, without anchor positioning`, async ({ page, testPage }) => {
        await withoutAnchorPositioning(page, testPage);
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
