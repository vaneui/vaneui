import { test, expect, endAnimations, waitForFocusIn, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PopupEdgeFixtures'] });

// A popup near a screen edge keeps its words whole, keeps its trigger in view and scrolls when too tall.

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

const boxOf = (loc: Locator): Promise<Box> => loc.evaluate((el) => {
  const b = el.getBoundingClientRect();
  return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
});
const viewportOf = (page: Page) => page.evaluate(() => ({
  width: document.documentElement.clientWidth, height: document.documentElement.clientHeight,
}));

/** How far down the page is scrolled. Compare it with `toBeCloseTo(y, 0)`: Firefox is a fraction of a pixel off. */
const scrollYOf = (page: Page) => page.evaluate(() => window.scrollY);

const frames = (page: Page, count = 2) => page.evaluate((n) => new Promise<void>((done) => {
  const next = () => { if (n-- > 0) requestAnimationFrame(next); else done(); };
  next();
}), count);
/** Inside its popup's scroll box and the window: whole, or cut by no more than `cut` of its height. */
const isInView = (item: Locator, cut = 0) => item.evaluate(async (el, share) => {
  // WebKit scrolls to an item a frame after that takes the focus
  for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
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

/** In words: 4px (or its offset) from the trigger, on the side asked for or across, in the window, aligned. */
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

/** In words: placed as `misplaced` wants, and as tall as the roomier side or its own limit, if less. */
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
/** Beside a trigger outside the window, it reaches only to the edge nearer to the window. */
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

        // min-content (the longest word) and max-content (one line), measured on a copy that nothing constrains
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
        // the content's width, up to half the screen; without calc-size() at least the size's minimum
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
        // as tall as the room from the trigger's top edge down or from its bottom edge up, whichever is larger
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
      await waitForFocusIn(menu);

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

    // WebKit retries the first position option on any style change inside, which sent a scrolled menu to its top.
    for (const [id, testId] of [['mid', 'edge-mid-menu'], ['side-down', 'edge-side-down-popup']] as const) {
      test(`${id}: a scrolled menu keeps its scroll position while the pointer moves over its items`, async ({ page }) => {
        await page.getByTestId(`edge-${id}-trigger`).click();
        const menu = page.getByTestId(testId);
        await expect(menu).toBeVisible();
        await waitForFocusIn(menu);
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
          expect(await scroll.evaluate((el) => el.scrollTop), `after hovering item ${i + 1}`).toBeCloseTo(start, 0);
        }
      });
    }
  });
}

// matchWidth, a width or a max-width is kept: such a popup must not grow to its content.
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

// WebKit retries its position options on every style change inside; without a cap, the scroll is lost.
test.describe('A popup that scrolls inside', () => {
  test.use({ sections: ['PopupScrollFixtures'], viewport: { width: 1000, height: 480 } });

  const partsOf = (page: Page, id: string) => {
    const popup = page.getByTestId(`scroll-${id}-popup`);
    return { popup, trigger: page.getByTestId(`scroll-${id}-trigger`), scroll: popup.locator('.vane-popup-scroll') };
  };
  /** 236px is a little under the middle: more room above than below, until the page scrolls by 60px. */
  const placeTrigger = async (page: Page, id: string, top = 236) => {
    await partsOf(page, id).trigger.evaluate((el, to) => window.scrollBy(0, el.getBoundingClientRect().top - to), top);
    await frames(page);
  };
  // within what every popup here can scroll; Firefox rounds it to a device pixel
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
        await waitForFocusIn(popup);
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

        // the opening animation draws it at 95%, so its box is read once that is over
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
        await waitForFocusIn(popup);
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
        // not even for the frame in which the popup moves (with three rows left there is nothing to scroll)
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

  // a wheel scrolls in every frame, so the popup is let go and held again many times
  for (const id of ['menu', 'side'] as const) {
    test(`${id}: it is beside its trigger, at its scroll position, once a page that scrolled for many frames stops`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      await placeTrigger(page, id);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await waitForFocusIn(popup);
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
        // ArrowUp opens the menu on its last item; a letter goes to the next item that starts with it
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

  // The limit is 320px: more than the room in the short window, less than it in the tall one.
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
      await waitForFocusIn(popup);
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

  // A script that sends the list to its end and back stops a smooth scroll that is under way.
  test.describe('while its list is still scrolling', () => {
    const setRows = async (page: Page, rows: number) => {
      await page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail })); }, rows);
      await frames(page);
    };
    /** Still for 300ms and 12 frames, since a busy machine draws few. Returns how far down it is. */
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
      await waitForFocusIn(partsOf(page, id).popup);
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
            const hasFocus = document.activeElement?.closest('[data-testid="scroll-plain-popup"]');
            if (rows.length < 60 || !hasFocus) { requestAnimationFrame(look); return; }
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
        // WebKit loses a moving popup's scroll: the list may stop where it was, but goes no further back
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

  // A page may animate every style change: the popup's place is never animated, the app's own colors are.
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
      // slow enough that each still runs some frames later on a busy machine
      await page.evaluate((ms) => { window.dispatchEvent(new CustomEvent('fixture:opening', { detail: ms })); }, 4000);
      await page.addStyleTag({ content: `
        * { transition: all 10s; }
        [data-tone] :is(.vane-popup, .vane-menu-item) { background-color: rgb(255, 0, 0) !important; }
        [data-tone="dim"] :is(.vane-popup, .vane-menu-item) { background-color: rgb(0, 128, 0) !important; opacity: 0.5; }
      ` });
      const { popup, trigger } = partsOf(page, 'menu');
      await placeTrigger(page, 'menu');
      /** In the page, because calls from here take too long on a busy machine: what runs 4 frames after `state`. */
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
      await expect(popup).toHaveAttribute('data-state', 'entered', { timeout: 15_000 });
      await endAnimations(page);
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

  // A popup's 20rem limit is on its list, not on the popup, so the browser places the popup again only when let go.
  test('centred: a long popup of links beside its trigger stays inside the window as the page scrolls', async ({ page }) => {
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
    for (const top of [376, 40, 236]) {
      await trigger.evaluate((el, to) => window.scrollBy(0, el.getBoundingClientRect().top - to), top);
      await frames(page, 6);
      const [p, t] = [await boxOf(popup), await boxOf(trigger)];
      const when = `its trigger ${top}px from the top of the window`;
      expect.soft(misplaced(p, t, 'placeRight', view), when).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(popup).toHaveCount(0);
      await open();
      const fresh = await boxOf(popup);
      expect.soft([p.left, p.top, p.height].map(Math.round), `${when}: it is where a popup opened now goes`).toEqual([fresh.left, fresh.top, fresh.height].map(Math.round));
    }
  });

  // The script places such a list, and has to keep it beside its trigger however fast that moves.
  test.describe('when its trigger moves', () => {
    const placeOf = (id: string) => (id === 'side' ? 'placeRightStart' : 'placeBottomStart');
    const openAt = async (page: Page, id: string, top?: number) => {
      const { popup, trigger } = partsOf(page, id);
      await placeTrigger(page, id, top);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(popup).toHaveAttribute('data-state', 'entered');
      await waitForFocusIn(popup);
      await frames(page, 6);
    };
    const wrongAt = (page: Page, id: string, limit?: number) => {
      const { popup, trigger } = partsOf(page, id);
      return wrongWhenLong(popup, trigger, placeOf(id), { limit });
    };
    /** Some browsers scroll by as much as the content above grows, to keep what is on screen in place. */
    const withoutScrollAnchoring = (page: Page) => page.addStyleTag({ content: 'html { overflow-anchor: none; }' });
    const addBanner = (trigger: Locator, height: number) => trigger.evaluate((el, px) => {
      el.closest('section')!.insertAdjacentHTML('afterbegin', `<p style="height: ${px}px; margin: 0">New: saved views</p>`);
    }, height);

    // No scroll and no resize tells of these. A trigger moved by a transform is left out: Firefox cannot follow it.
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

    // The page jumps, and again a few frames later. 320px is more than the room after some of these steps.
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

    // Tied to a trigger in a sticky header, the list left the window in Firefox. Only a real wheel shows it.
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
        const [from, before] = [await scrollYOf(page), await boxOf(trigger)];
        for (let i = 0; i < turns; i++) {
          await page.mouse.wheel(0, by);
          await page.waitForTimeout(30);
        }
        await expect.poll(() => scrollYOf(page), `${name}: the page scrolled`).toBeCloseTo(from + by * turns, 0);
        await frames(page, 12);
        expect((await boxOf(trigger)).top, `${name}: its trigger stays where it is`).toBeCloseTo(before.top, 0);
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
        const start = await scrollYOf(page);
        const view = await viewportOf(page);
        // over the page, away from the list
        await page.mouse.move(980, 20);
        const wheelTo = async (y: number) => {
          const by = Math.sign(y - await scrollYOf(page)) * 100;
          for (let i = 0; i < 8; i++) {
            await page.mouse.wheel(0, by);
            await page.waitForTimeout(30);
          }
          await expect.poll(() => scrollYOf(page)).toBeCloseTo(y, 0);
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

  // A filter leaves a few rows, the window grows, or the trigger scrolls to where the room is.
  for (const id of ['items', 'side']) {
    test(`${id}: it has all its height again when its rows or the room let it`, async ({ page }) => {
      const { popup, trigger, scroll } = partsOf(page, id);
      const setRows = (rows: number) => page.evaluate((detail) => { window.dispatchEvent(new CustomEvent('fixture:rows', { detail })); }, rows);
      const open = async () => {
        await trigger.focus();
        await page.keyboard.press('Enter');
        await expect(popup).toHaveAttribute('data-state', 'entered');
        await waitForFocusIn(popup);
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

// WebKit places a popup one page scroll away from a trigger that sits in another fixed box.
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
    /** The button sits in the page, in a box that was never fixed. */
    inPage?: boolean;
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
    /** Props of the popup beyond these: a style, a class, a prop of an app. */
    props?: Record<string, unknown>;
    /** What its button sits in, which opens from a button at `at`. */
    parent?: 'popup' | 'modal';
    /** How long that parent, or the File menu, takes to open, in ms. */
    opening?: number;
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
    if (bar.kind !== 'tooltip' && bar.props?.autoFocus !== false) await waitForFocusIn(popup);
    await frames(page, 4);
    return { trigger: await boxOf(trigger), popup: await boxOf(popup) };
  };
  const closeBar = async (page: Page) => {
    await page.keyboard.press('Escape');
    await expect(barParts(page).popup).toHaveCount(0);
  };
  /** From now on, in the page: the box of the popup in each of the first `count` frames it shows in. */
  const watchPopup = (page: Page, count: number) => page.evaluate((n) => new Promise<Box[]>((done) => {
    const drawn: Box[] = [];
    const look = () => {
      const popup = document.querySelector('[data-testid="beside-bar-popup"]');
      if (popup) drawn.push(popup.getBoundingClientRect().toJSON());
      if (drawn.length < n) requestAnimationFrame(look); else done(drawn);
    };
    requestAnimationFrame(look);
  }), count);
  /** The boxes of the open popup and its button, now and in each of the `count` frames after its button gets `style`. */
  const watchWhile = (page: Page, style: Record<string, string>, count: number) => page.evaluate(([css, n]) => new Promise<Record<'popup' | 'trigger', Box>[]>((done) => {
    const boxIn = (id: string): Box => document.querySelector(`[data-testid="beside-bar-${id}"]`)!.getBoundingClientRect().toJSON();
    const drawn: Record<'popup' | 'trigger', Box>[] = [];
    const look = () => {
      drawn.push({ popup: boxIn('popup'), trigger: boxIn('trigger') });
      if (drawn.length === 1) Object.assign(document.querySelector<HTMLElement>('[data-testid="beside-bar-trigger"]')!.style, css);
      if (drawn.length <= n) requestAnimationFrame(look); else done(drawn);
    };
    requestAnimationFrame(look);
  }), [style, count] as const);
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
    await expect.poll(() => page.evaluate(() => window.scrollX)).toBeCloseTo(x, 0);
    await expect.poll(() => scrollYOf(page)).toBeCloseTo(y, 0);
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

  // A breakpoint or a script changes the header, and WebKit goes on placing a popup as in the fixed one.
  for (const [position, at] of [
    ['absolute', { position: 'absolute', left: 400, top: 620 }],
    ['sticky', { position: 'sticky', width: 'max-content', marginLeft: 400, top: 220 }],
  ] as const) {
    test(`a popup on a button in a fixed bar that turns ${position} on a scrolled page opens beside it`, async ({ page }) => {
      await page.addStyleTag({ content: '[data-testid="popup-beside-section"] { height: 2000px; }' });
      await scrollPage(page, { width: 1000, x: 0, y: 400 });
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const place of SIDES) {
        await moveBar(page, { at: middle });
        const { popup, trigger } = await openBar(page, { place, at });
        expect(Math.round(trigger.top), 'where its button is in the window').toBe(220);
        wrong.push(...misplaced(popup, trigger, place, view).map((what) => `${place}: ${what}`));
        await closeBar(page);
      }
      expect(wrong).toEqual([]);
    });
  }

  /** Waits until the button and its popup have been in the same place for six frames. */
  const waitForRest = (page: Page) => page.evaluate(async (ids) => {
    const places = () => ids.map((id) => {
      const { left, top, width, height } = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
      return [left, top, width, height].join();
    }).join();
    for (let last = '', same = 0; same < 6; await new Promise(requestAnimationFrame)) {
      const now = places();
      same = now === last ? same + 1 : 0;
      last = now;
    }
  }, ['beside-bar-trigger', 'beside-bar-popup']);
  /** Scrolls the page, and waits until the open popup has its place again. */
  const scrollBy = async (page: Page, by: number) => {
    await page.evaluate((down) => window.scrollBy(0, down), by);
    await waitForRest(page);
  };
  /** In words: how the open popup jumps, in the next 30 frames, while `style` moves its button. */
  const jumpsWhile = async (page: Page, style: { transform: string; transition: string }): Promise<string[]> => {
    const furthest = (a: Box, b: Box) => Math.max(...(['left', 'top', 'right', 'bottom'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    const drawn = await watchWhile(page, style, 30);
    const by = (part: 'popup' | 'trigger', i: number) => (i > 0 ? furthest(drawn[i][part], drawn[i - 1][part]) : 0);
    const jumps = drawn.flatMap((_, i) => {
      // (some browsers have it in its new place a frame after its button)
      const button = Math.max(by('trigger', i), by('trigger', i - 1));
      return by('popup', i) > button + 1 ? [`it jumps by ${by('popup', i).toFixed(1)}px in frame ${i}, its button by ${button.toFixed(1)}px`] : [];
    });
    // Firefox leaves it where it was, the others take it along
    const moved = furthest(drawn[0].popup, drawn[drawn.length - 1].popup);
    if (moved > 5) jumps.push(`it ends up ${Math.round(moved)}px from where it was`);
    await barParts(page).trigger.evaluate((el) => { Object.assign(el.style, { transition: 'none', transform: '' }); });
    return jumps;
  };
  const LIFTS = ['translateY(-4px)', 'scale(1.1)'];

  /** Where an app's own style, class or prop puts a popup: the edges that are right, and its size where it sets one. */
  type OwnPlace = [name: string, place: string, props: Record<string, unknown>, at: (trigger: Box, popup: Box, view: { width: number; height: number }) => { left: number[]; top: number[]; width?: number; height?: number }];
  const levelWith = (t: Box, p: Box) => (t.top + t.bottom - p.height) / 2;
  const OWN_CLASSES = `
    .fixture-corner { position-area: bottom right !important; }
    .fixture-beside { position-area: right span-bottom !important; }
    .fixture-over { position-area: center !important; }
    .fixture-half { width: 50%; }
    .fixture-dropped { transform: translateY(20px); }
    .fixture-scaled { scale: 0.9; }
    .fixture-relative { position: relative; }
  `;
  // (without room there, a browser may turn one around to the opposite corner)
  const AT_THE_CORNER: OwnPlace[] = [
    ['position-area: bottom right', 'placeBottomStart', { className: 'fixture-corner' }, (t, p) => ({ left: [t.right, t.left - p.width], top: [t.bottom + 4, t.top - 4 - p.height] })],
    ['position-area: right span-bottom', 'placeBottomStart', { className: 'fixture-beside' }, (t, p) => ({ left: [t.right, t.left - p.width], top: [t.top + 4, t.bottom - 4 - p.height] })],
    // (half of its gap is above it)
    ['position-area: center', 'placeBottomStart', { className: 'fixture-over' }, (t, p) => ({ left: [(t.left + t.right - p.width) / 2], top: [levelWith(t, p) + 2] })],
    ['justifySelfEnd', 'placeRight', { justifySelfEnd: true }, (t, p, view) => ({ left: [view.width - p.width], top: [levelWith(t, p)] })],
    ['a style of half the room', 'placeLeft', { style: { width: '50%' } }, (t, p) => ({ left: [t.left - 4 - p.width], top: [levelWith(t, p)], width: t.left / 2 })],
    ['a class of half the room', 'placeLeft', { className: 'fixture-half' }, (t, p) => ({ left: [t.left - 4 - p.width], top: [levelWith(t, p)], width: t.left / 2 })],
  ];
  const IN_THE_PAGE: OwnPlace = ['position: relative', 'placeLeft', { className: 'fixture-relative' }, (t, p) => ({ left: [t.left - 4 - p.width], top: [levelWith(t, p)] })];
  const OWN_PLACES: OwnPlace[] = [
    ['hFull', 'placeRight', { hFull: true }, (t) => ({ left: [t.right + 4], top: [t.top], height: t.height })],
    ['alignSelfStart', 'placeRight', { alignSelfStart: true }, (t) => ({ left: [t.right + 4], top: [t.top] })],
    ['alignSelfEnd', 'placeLeft', { alignSelfEnd: true }, (t, p) => ({ left: [t.left - 4 - p.width], top: [t.bottom - p.height] })],
    ['justifySelfStart', 'placeBottom', { justifySelfStart: true }, (t) => ({ left: [0], top: [t.bottom + 4] })],
    ['a nudge by top and left', 'placeBottomStart', { style: { top: 6, left: 10 } }, (t) => ({ left: [t.left + 10], top: [t.bottom + 4 + 6] })],
    ['a margin', 'placeBottomStart', { style: { marginLeft: -12 } }, (t) => ({ left: [t.left - 12], top: [t.bottom + 4] })],
    ['a translate', 'placeRight', { style: { translate: '0 20px' } }, (t, p) => ({ left: [t.right + 4], top: [levelWith(t, p) + 20] })],
    ['a transform in a class', 'placeRight', { className: 'fixture-dropped' }, (t, p) => ({ left: [t.right + 4], top: [levelWith(t, p) + 20] })],
    // (scaled from its centre: a twentieth of its own width further from its button)
    ['a transform that scales', 'placeRight', { style: { transform: 'scale(0.9)' } }, (t, p) => ({ left: [t.right + 4 + p.width / 18], top: [levelWith(t, p)] })],
    ['a scale', 'placeRight', { className: 'fixture-scaled' }, (t, p) => ({ left: [t.right + 4 + p.width / 18], top: [levelWith(t, p)] })],
  ];
  /** How far the open popup is from where the app puts it, or from there pushed into the window; and its size from its own. */
  const offItsOwnPlace = async (page: Page, [, , , at]: OwnPlace): Promise<number> => {
    const { popup, trigger } = barParts(page);
    const [p, t, view] = [await boxOf(popup), await boxOf(trigger), await viewportOf(page)];
    const { left, top, width = p.width, height = p.height } = at(t, p, view);
    const from = (now: number, places: number[], room: number) => Math.min(...places.flatMap((place) => [place, Math.max(0, Math.min(place, room))]).map((place) => Math.abs(now - place)));
    return Math.max(from(p.left, left, view.width - p.width), from(p.top, top, view.height - p.height), Math.abs(p.width - width), Math.abs(p.height - height));
  };

  // What an app does to a popup, or to the page around it, is no mistake of the browser to put right.
  for (const [where, y] of [['on a page at its top', 0], ['on a scrolled page', 300]] as const) {
    test.describe(`${where}, a popup that the browser puts in its place`, () => {
      /** A button in the page, not in a fixed box: `left` and `top` are its place in the window. */
      const inPage = (left: number, top: number, zoom = 1): Pick<Bar, 'at' | 'inPage'> => (
        { inPage: true, at: { position: 'absolute', left: left / zoom, top: (top + y) / zoom } });
      const centreOf = (box: Box) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 });
      const NEAR_BOTTOM = 432;

      test.beforeEach(async ({ page }) => {
        await scrollPage(page, { width: 1000, x: 0, y });
      });

      for (const zoom of [1.25, 0.8]) {
        test(`opens beside its button where the app has a zoom of ${zoom}`, async ({ page }) => {
          const view = await viewportOf(page);
          const wrong: string[] = [];
          for (const zoomed of ['the page', 'a box around it'] as const) {
            const [onPage, onBox] = zoomed === 'the page' ? [zoom, 1] : [1, zoom];
            await page.evaluate(([to, down]) => { document.body.style.zoom = `${to}`; window.scrollTo(0, down); }, [onPage, y]);
            for (const [bar, top] of [
              [{ kind: 'menu', place: 'placeBottomStart' }, 180], [{ kind: 'menu', place: 'placeBottomStart' }, NEAR_BOTTOM],
              [{ place: 'placeRight' }, 180], [{ place: 'placeRight' }, NEAR_BOTTOM], [{ place: 'placeLeftEnd' }, 220],
              [{ kind: 'tooltip', place: 'placeTop' }, 220],
            ] as [Omit<Bar, 'at'>, number][]) {
              const { popup } = barParts(page);
              // with its own animation, as in an app
              const props = { noAnimation: false, portal: zoomed === 'the page' };
              const place = inPage(400, top, zoom);
              const opened = await openBar(page, { ...bar, ...place, at: { ...place.at, zoom: onBox }, props });
              await expect(popup).toHaveAttribute('data-state', 'entered');
              await frames(page, 4);
              const [p, t] = [await boxOf(popup), opened.trigger];
              expect(Math.round(t.top), 'where its button is in the window').toBe(top);
              // one that cannot be centred may be pushed up or cut off, but never be further from its button
              const isOnItsWay = p.top >= view.height - p.height - 1 && centreOf(p).y <= centreOf(t).y + 1;
              wrong.push(...misplaced(p, t, bar.place!, view, 4 * zoom)
                .filter((what) => !(bar.place === 'placeRight' && what.startsWith('out of') && isOnItsWay))
                .map((what) => `zoom on ${zoomed}, ${bar.kind ?? 'popup'} ${bar.place}, button at ${top}px: ${what}`));
              await closeBar(page);
            }
          }
          expect(wrong).toEqual([]);
        });
      }

      test('stays on its centre when the app scales or turns it, also as it opens', async ({ page }) => {
        await page.addStyleTag({ content: `
          .fixture-scaled { scale: 0.9; }
          .fixture-turned { rotate: -3deg; }
          .fixture-grows { transition: scale .2s; } @starting-style { .fixture-grows { scale: 0.95; } }
          .fixture-unrolls { transform-origin: right; }
        ` });
        const rightEdgeOf = (box: Box) => ({ ...centreOf(box), x: box.right });
        const looks: [name: string, props: Record<string, unknown>, stays: typeof centreOf][] = [
          ...['fixture-scaled', 'fixture-turned', 'fixture-grows'].map((className): [string, Record<string, unknown>, typeof centreOf] => [className, { className }, centreOf]),
          ["the library's own opening", { noAnimation: false }, centreOf],
          ['that opening from its right edge', { noAnimation: false, className: 'fixture-unrolls' }, rightEdgeOf],
        ];
        const wrong: string[] = [];
        for (const [place, top] of [['placeBottom', 180], ['placeTopEnd', 220], ['placeRight', 180], ['placeRight', NEAR_BOTTOM]] as const) {
          const bar: Bar = { place, ...inPage(400, top), rows: 4 };
          const { popup, trigger } = await openBar(page, bar);
          await closeBar(page);
          for (const [name, props, stays] of looks) {
            const plain = stays(popup);
            const drawn = watchPopup(page, 20);
            await openBar(page, { ...bar, props });
            // near the bottom one that the app moves may be anywhere from the place of a plain one to level with its button
            const lowest = top === NEAR_BOTTOM && !('noAnimation' in props) ? centreOf(trigger).y : plain.y;
            const off = (await drawn).map((box) => {
              const { x, y: down } = stays(box);
              return Math.max(Math.abs(x - plain.x), plain.y - down, down - lowest);
            });
            const most = Math.max(...off);
            if (most > 2) wrong.push(`${name}, ${place}, button at ${top}px: ${Math.round(most)}px off in frame ${off.indexOf(most) + 1} of ${off.length}`);
            await closeBar(page);
          }
        }
        expect(wrong).toEqual([]);
      });

      test('moves only while its button does when that lifts or grows, and stays beside it', async ({ page }) => {
        const wrong: string[] = [];
        for (const place of ['placeBottomStart', 'placeRight']) {
          for (const transform of LIFTS) {
            for (const transition of ['none', 'transform .15s']) {
              await openBar(page, { place, ...inPage(400, 180) });
              wrong.push(...(await jumpsWhile(page, { transform, transition })).map((what) => `${transform}, transition ${transition}, ${place}: ${what}`));
              await closeBar(page);
            }
          }
        }
        expect(wrong).toEqual([]);
      });

      test('stays where a position, an alignment or a width of the app puts it, near the corner of the window', async ({ page, browserName }) => {
        await page.addStyleTag({ content: OWN_CLASSES });
        const wrong: string[] = [];
        // (Firefox keeps one that is not fixed in the first window of the page, off its button)
        for (const own of browserName === 'firefox' ? AT_THE_CORNER : [...AT_THE_CORNER, IN_THE_PAGE]) {
          const [name, place, props] = own;
          // (a page scrolls to a control that takes the focus outside the window)
          await openBar(page, { place, ...inPage(900, NEAR_BOTTOM), props: { ...props, autoFocus: false } });
          const off = await offItsOwnPlace(page, own);
          if (off > 1) wrong.push(`${name}, ${place}: ${Math.round(off)}px off`);
          await closeBar(page);
        }
        expect(wrong).toEqual([]);
      });

      test('stays on its side of its button with hFull, also as the page scrolls', async ({ page, browserName }) => {
        const wrong: string[] = [];
        for (const [place, top] of [['placeTop', 210], ['placeBottom', 250]] as const) {
          await openBar(page, { place, ...inPage(400, top), props: { hFull: true } });
          // (Chromium may turn the first one around, and Firefox both, to the side with more room)
          const mayTurn = browserName === 'firefox' || (browserName === 'chromium' && place === 'placeTop');
          for (const by of [0, 40]) {
            await scrollBy(page, by);
            const { popup, trigger } = barParts(page);
            const [p, t] = [await boxOf(popup), await boxOf(trigger)];
            const gaps = place === 'placeTop' ? [t.top - p.bottom, p.top - t.bottom] : [p.top - t.bottom, t.top - p.bottom];
            const isBeside = gaps.slice(0, mayTurn ? 2 : 1).some((gap) => gap > -1 && gap < 5);
            if (!isBeside) wrong.push(`${place}, scrolled by ${by}px: ${Math.round(p.top)}..${Math.round(p.bottom)}, its button ${Math.round(t.top)}..${Math.round(t.bottom)}`);
          }
          await closeBar(page);
          await page.evaluate((to) => window.scrollTo(0, to), y);
        }
        expect(wrong).toEqual([]);
      });
    });
  }

  // On a scrolled page Chromium loses a button in a popup that still grows, and Firefox one in a box that moves.
  for (const parent of ['popup', 'modal'] as const) {
    test.describe(`on a scrolled page, on a button in a ${parent}, a popup that the browser puts in its place`, () => {
      test.describe.configure({ timeout: 90_000 });

      /** Opens the parent and the popup in it from the keyboard, that one while the parent still opens or once it is open. */
      const openInParent = async (page: Page, bar: Omit<Bar, 'at'>, when: 'as it opens' | 'once it is open' = 'as it opens') => {
        await moveBar(page, { ...bar, parent, inPage: true, at: { left: 300, top: 360 }, opening: 400 });
        const holder = page.getByTestId('beside-parent');
        await page.getByTestId('beside-parent-trigger').focus();
        await page.keyboard.press('Enter');
        await expect(holder).toBeVisible();
        await waitForFocusIn(holder);
        if (when === 'once it is open') await expect(holder).toHaveAttribute('data-state', 'entered');
        await barParts(page).trigger.focus();
        await page.keyboard.press('Enter');
        await expect(barParts(page).popup).toBeVisible();
        await expect(holder).toHaveAttribute('data-state', 'entered');
        await waitForRest(page);
      };
      const closeParent = async (page: Page) => {
        await closeBar(page);
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('beside-parent')).toHaveCount(0);
        await page.evaluate(() => window.scrollTo(0, 300));
      };

      test.beforeEach(async ({ page }) => {
        await scrollPage(page, { width: 1000, x: 0, y: 300 });
      });

      test('stays where a style, a class or a prop of the app puts it, in every frame', async ({ page, browserName }) => {
        await page.addStyleTag({ content: `${OWN_CLASSES} [data-testid="beside-bar-trigger"] { height: 160px; }` });
        const { popup, trigger } = barParts(page);
        const wrong: string[] = [];
        for (const own of [...AT_THE_CORNER, ...OWN_PLACES]) {
          const [name, place, props] = own;
          const check = async (when: string, slack = 1) => {
            const off = await offItsOwnPlace(page, own);
            if (off > slack) wrong.push(`${name}, ${place}, ${when}: ${Math.round(off)}px off`);
          };
          await openInParent(page, { place, props });
          // the parent opens from 95% of its size, and Chromium leaves the popup off by as much of the way to the page's top
          await check('as it opened', browserName === 'chromium' ? 0.05 * (300 + (await boxOf(trigger)).bottom) : 1);
          await scrollBy(page, 30);
          await check('after a scroll');
          // something above the button grows
          const late = await popup.evaluate(async (el, [id, px]) => {
            const button = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
            const distance = () => el.getBoundingClientRect().top - button.getBoundingClientRect().top;
            const before = distance();
            button.parentElement!.style.paddingTop = px;
            const seen: number[] = [];
            for (let i = 0; i < 6; i++) {
              seen.push(Math.abs(distance() - before));
              await new Promise(requestAnimationFrame);
            }
            return seen.findLastIndex((off) => off > 1) + 1;
          }, ['beside-bar-trigger', '60px']);
          if (late > 0) wrong.push(`${name}, ${place}: in its place ${late} frames after its button`);
          await closeParent(page);
        }
        expect(wrong).toEqual([]);
      });

      test('moves only while its button does when that lifts or grows', async ({ page, browserName }) => {
        const wrong: string[] = [];
        for (const place of ['placeBottomStart', 'placeRight']) {
          for (const transform of LIFTS) {
            for (const when of ['as it opens', 'once it is open'] as const) {
              // (there Chromium leaves it off by a part of the scroll, which is to be put right)
              if (when === 'as it opens' && browserName === 'chromium' && parent === 'popup') continue;
              await openInParent(page, { place }, when);
              if (when === 'once it is open') await scrollBy(page, 30);
              const jumps = await jumpsWhile(page, { transform, transition: 'transform .15s' });
              wrong.push(...jumps.map((what) => `${transform}, ${place}, opened ${when}: ${what}`));
              await closeParent(page);
            }
          }
        }
        expect(wrong).toEqual([]);
      });
    });
  }

  // WebKit's room for it differs by axis, and a right-to-left page scrolls to negative offsets.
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
          // with no room on that side, the browser keeps a centred one in the window, over its trigger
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

  // The page is longer and wider than the window, so a browser may see room for a popup where nobody can.
  test.describe('a short popup centred on a button near an edge of the window', () => {
    const VIEW = { width: 560, height: 420 };
    test.use({ viewport: VIEW });

    const NOTE = 'Billing, members and API keys are here. Only an owner of this workspace can change them.';
    const KINDS: Omit<Bar, 'at'>[] = [{ rows: 4 }, { rows: 4, arrow: true }, { rows: 4, offset: -8 }, { kind: 'menu', rows: 4 }, { kind: 'tooltip', text: NOTE, maxWidth: 160 }];

    /** Scrolls the page to `y` and puts the button at `top` in the window, by a margin when it is in the flow of the page. */
    const putButtonAt = async (page: Page, bar: Bar, top: number, y: number): Promise<Bar> => {
      const inFlow = bar.at.position === 'static';
      const withAt = (at: Bar['at']): Bar => ({ ...bar, at: { ...bar.at, ...at } });
      await moveBar(page, withAt(inFlow ? { marginTop: 0 } : { top }));
      const { trigger } = barParts(page);
      const natural = await trigger.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      const placed = withAt(inFlow ? { marginTop: top + y - natural } : { top });
      await moveBar(page, placed);
      await page.evaluate((to) => window.scrollTo(0, to), y);
      expect([(await boxOf(trigger)).top, await scrollYOf(page)].map(Math.round), 'the button and the scroll of the page').toEqual([top, y]);
      return placed;
    };

    /** Opens it and goes to its last control with the keyboard. In words: what someone finds wrong on the way. */
    const wrongWith = async (page: Page, bar: Bar, top: number, y = 0): Promise<string[]> => {
      const { popup: p, trigger: t } = await openBar(page, await putButtonAt(page, bar, top, y));
      const { popup } = barParts(page);
      // the tip of the arrow is 5px out of its popup
      const wrong = misplaced(p, t, bar.place!, await viewportOf(page), bar.offset ?? (bar.arrow ? 9 : 4));
      const hidden = await popup.locator('.vane-popup-scroll').evaluate((el) => el.scrollHeight - el.clientHeight);
      if (hidden > 1) wrong.push(`${hidden}px of it do not show`);
      if (bar.arrow) {
        const arrow = await boxOf(popup.locator('.vane-popup-arrow'));
        const [centre, from, to] = /Top|Bottom/.test(bar.place!)
          ? [(arrow.left + arrow.right) / 2, t.left, t.right] : [(arrow.top + arrow.bottom) / 2, t.top, t.bottom];
        const off = Math.max(from - centre, centre - to);
        if (off > 1) wrong.push(`its arrow is ${Math.round(off)}px beside its button`);
      }
      if (bar.kind !== 'tooltip') {
        const last = popup.locator('.vane-popup-scroll button').last();
        for (let i = 1; i < bar.rows!; i++) await page.keyboard.press(bar.kind === 'menu' ? 'ArrowDown' : 'Tab');
        await expect(last).toBeFocused();
        await frames(page);
        if (!(await isInView(last))) wrong.push('its last control does not show');
      }
      const now = await scrollYOf(page);
      if (Math.abs(now - y) > 0.5) wrong.push(`the page scrolled by ${now - y}px`);
      await closeBar(page);
      const name = `${bar.kind ?? 'popup'} ${bar.place}${bar.arrow ? ' with an arrow' : ''}${bar.offset ? ` ${-bar.offset}px over it` : ''}${bar.matchWidth ? ' with matchWidth' : ''}`;
      return wrong.map((what) => `${name}, button from ${[t.left, t.top].map(Math.round)} to ${[t.right, t.bottom].map(Math.round)}: ${what}`);
    };

    // (its button is 32px tall)
    const [NEAR_TOP, NEAR_BOTTOM] = [16, VIEW.height - 32 - 16];
    const IN_FLOW = { position: 'static', width: 'max-content' };
    for (const [where, atLeft, atRight, y] of [
      ['in a fixed sidebar', { left: 16 }, { right: 16 }, 0],
      ['in the page', IN_FLOW, { ...IN_FLOW, marginLeft: 'auto' }, 0],
      ['in a page scrolled by 300px', IN_FLOW, { ...IN_FLOW, marginLeft: 'auto' }, 300],
    ] as [string, Bar['at'], Bar['at'], number][]) {
      test(`${where}: beside a button near the bottom or the top it shows whole, and its last control can be reached`, async ({ page }) => {
        await scrollPage(page, { width: VIEW.width, x: 0, y });
        const wrong: string[] = [];
        for (const kind of KINDS) {
          for (const [place, at] of [['placeRight', atLeft], ['placeLeft', atRight]] as const) {
            for (const top of [NEAR_BOTTOM, NEAR_TOP]) wrong.push(...await wrongWith(page, { ...kind, place, at }, top, y));
          }
        }
        expect(wrong).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollHeight), 'the page goes on below the window').toBeGreaterThan(y + 1.5 * VIEW.height);
      });
    }

    test('above or below a button near the left or the right edge it shows whole, on a page wider than the window', async ({ page }) => {
      await scrollPage(page, { width: 3000, x: 0, y: 0 });
      const wrong: string[] = [];
      for (const kind of [...KINDS, { kind: 'menu', rows: 4, matchWidth: true } as const]) {
        for (const place of ['placeBottom', 'placeTop']) {
          for (const at of [{ left: 16 }, { right: 16 }] as Bar['at'][]) wrong.push(...await wrongWith(page, { ...kind, place, at }, 200));
        }
      }
      expect(wrong).toEqual([]);
    });
  });

  // Only a popup on the left or right can be pushed into the window over its trigger; these must not be.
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

  // Browsers size a popup from where its trigger was before anything scrolled, so a menu came out too narrow.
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

    // Where neither side has the room, the menu gets narrower instead of covering its button.
    test.describe('beside it, where neither side has room for the width it had', () => {
      /** In words: beside its button, over no part of it, and as wide as it was or as the roomier side. */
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
          // Labels depend on the font, so a paragraph goes in too: it fills the room beside the button in any font.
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

  // As wide as the room beside its button, not as the window, which would cover the button.
  test.describe('a long popup with `wFull`', () => {
    // there is more room on the left of the button: one that was asked for on the right stays there, as a short one does
    const at = { left: 600, top: 220 };
    const FULL: [what: string, bars: Bar[]][] = [
      ['below its button', [{ place: 'placeBottomStart', full: 'wFull', at }]],
      ['beside its button', [{ place: 'placeRightStart', full: 'wFull', at }]],
      ['with a max-width of its own, less than the room there or more', [300, 700].map((maxWidth) => ({ place: 'placeRightStart', full: 'wFull', maxWidth, at }))],
    ];
    /** `turns`: the side asked for has less room than a menu needs, so it goes to the other one. */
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

  // It hangs from its trigger's top edge or stands on its bottom edge, and never fills the other side.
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
            expect(await scrollYOf(page), 'the page is scrolled').toBeGreaterThan(50);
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

  /** As in Safari before 26 and Firefox before 147: no anchor positioning, so the script places every popup. */
  const withoutAnchorPositioning = async (page: Page, testPage: string) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS) as (...args: string[]) => boolean;
      CSS.supports = (...args: string[]) => !/position-area/.test(args[0]) && supports(...args);
    });
    let checks = 0;
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(/\(anchor-name:/g, () => { checks++; return '(no-anchor-name:'; });
      // Safari before 26 does not read justify-self and align-self on a box between two insets either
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

  // The browser pushes such a popup into the window, over its trigger, and the script has to do the same.
  test.describe('with room for it on neither side of the trigger', () => {
    const WIDTH = 262;
    const PLACES = ['Right', 'Left'].flatMap((side) => ['Start', '', 'End'].map((align) => `place${side}${align}`));
    // the trigger is 65px wide and 32px tall; at the bottom and at the top the popup is pushed up or down too
    const SPOTS: Record<string, number>[] = [{ left: 94, top: 200 }, { left: 140, top: 200 }, { left: 94, bottom: 8 }, { left: 140, top: 8 }];
    const expectPushedIn = async (page: Page, { scrollTo }: { scrollTo?: [number, number] } = {}) => {
      const view = await viewportOf(page);
      const wrong: string[] = [];
      for (const at of SPOTS) {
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
        test(`a popup beside its trigger is pushed into the window on a page ${where}`, async ({ page }) => {
          await scrollPage(page, size);
          await expectPushedIn(page);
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

  // On a phone a hover card must not cover the button it belongs to.
  test.describe('a popup beside its button, placed on the screen by the script', () => {
    const LABEL = 'Invoices that are due this week';
    /** More than the window holds on one line, in any font. */
    const TEXT = Array(5).fill(LABEL).join(', ');
    const LONG_TEXT = Array(12).fill(LABEL).join(', ');
    const softly = expect.configure({ soft: true, timeout: 2000 });

    /** In words: beside its button, over no part of it, as wide as its content or the roomier side. */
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

  /** Opens the menu in the page, its trigger near the top of the window, and a submenu of it, by default once it is open. */
  const openSubmenu = async (page: Page, id: 'short' | 'long', { whileOpening = false } = {}) => {
    await page.getByTestId('beside-menu-trigger').evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 60));
    expect(await scrollYOf(page), 'the page is scrolled').toBeGreaterThan(200);
    await page.getByTestId('beside-menu-trigger').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(':focus')).toHaveText('Rename');
    const trigger = page.getByTestId(`beside-${id}-trigger`);
    // Chromium leaves the submenu up to 2px off its item when it opens in the last frames of the menu's growth
    if (!whileOpening) await expect(page.locator('.vane-popup', { has: trigger })).toHaveAttribute('data-state', 'entered');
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

  test('a submenu opened while its menu is still growing ends up beside its item', async ({ page }) => {
    // slow enough for the keys to come while the menu grows, on a slow machine too
    await moveBar(page, { at: { right: 8, bottom: 8 }, opening: 1500 });
    // an offset from the menu's scale grows with the scroll of the page, so the page is scrolled far
    await page.getByTestId('popup-beside-section').evaluate((el) => (el.style.marginTop = '1500px'));
    const { trigger, popup } = await openSubmenu(page, 'short', { whileOpening: true });
    await expect(page.locator('.vane-popup', { has: trigger })).toHaveAttribute('data-state', 'entered');
    await frames(page, 4);
    expect(misplaced(await boxOf(popup), await boxOf(trigger), 'placeRightStart', await viewportOf(page))).toEqual([]);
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
      // the last item has focus: with more room it stays in view, with less the submenu may cut it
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
      // Chromium tries five position options at most, and the ones that cap a centred popup come later
      const wrong = misplaced(await boxOf(popup), await boxOf(trigger), 'placeBottom', await viewportOf(page));
      expect.soft(browserName === 'chromium' ? wrong.filter((what) => what.startsWith('out of')) : wrong).toEqual([]);
      expect.soft(await isInView(last), 'its last row is in view').toBe(true);
      // the pointer over a row is a style change inside it
      await last.hover();
      await frames(page, 4);
      expect.soft(await isInView(last), 'its last row stays in view').toBe(true);
    });
  }

  // The popup's own limit holds where the script places it too. 200px is less than any room here.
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
      await waitForFocusIn(popup);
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
