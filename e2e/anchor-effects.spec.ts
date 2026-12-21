import { test, expect, getSegmentSurface, TRANSPARENT, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SegmentedControlFixtures', 'AnchorEffectsFixtures'] });

// Effects drawn with CSS anchor positioning (fixtures: AnchorEffectsFixtures and the
// SegmentedControl fixtures in e2e/fixtures/test-fixtures.tsx). Chromium supports anchor
// positioning, so every test here sees the effects; a browser without it keeps the plain look,
// which the rules leave inside `@supports (anchor-name: --a)`.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="anchor-effects-section"]');
});

type Rect = { x: number; y: number; width: number; height: number };

/** A segment's data-testid lands on its radio; the segment is the <label> around it */
const segment = (page: Page, testId: string) => page.getByTestId(testId).locator('xpath=..');

/** An element's ::before (the segment indicator, the glide pill) as a rect in page coordinates, or
 *  null when it is not drawn */
const beforeRect = (control: Locator) => control.evaluate((el): Rect | null => {
  const style = getComputedStyle(el, '::before');
  if (style.content === 'none') return null;
  const box = el.getBoundingClientRect();
  return {
    x: box.x + el.clientLeft + parseFloat(style.left),
    y: box.y + el.clientTop + parseFloat(style.top),
    width: parseFloat(style.width),
    height: parseFloat(style.height),
  };
});

const rectOf = (locator: Locator) => locator.evaluate((el): Rect => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
});

const near = (a: Rect | null, b: Rect, tolerance = 0.5) =>
  !!a && Math.abs(a.x - b.x) < tolerance && Math.abs(a.y - b.y) < tolerance &&
  Math.abs(a.width - b.width) < tolerance && Math.abs(a.height - b.height) < tolerance;

const anchorName = (locator: Locator) => locator.evaluate(el => getComputedStyle(el).getPropertyValue('anchor-name').trim());

const ownSurface = (locator: Locator) => locator.evaluate(el => {
  const style = getComputedStyle(el);
  return { bg: style.backgroundColor, shadow: style.boxShadow };
});

test.describe('SegmentedControl sliding indicator', () => {
  test('sits on the selected segment', async ({ page }) => {
    const control = page.getByTestId('ae-seg');
    expect(near(await beforeRect(control), await rectOf(segment(page, 'ae-seg-a')))).toBe(true);
  });

  test('moves to the segment selected next, with a transition', async ({ page }) => {
    const control = page.getByTestId('ae-seg');
    const transition = await control.evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return { property: style.transitionProperty, duration: parseFloat(style.transitionDuration) };
    });
    expect(transition.property).toContain('left');
    expect(transition.duration).toBeGreaterThan(0);

    const target = segment(page, 'ae-seg-c');
    await page.getByTestId('ae-seg-c').click();
    // the widest segment: the indicator grows to its width as it moves
    await expect.poll(async () => near(await beforeRect(control), await rectOf(target)), { timeout: 10_000 }).toBe(true);
    expect(await anchorName(target)).toBe('--vane-segment');
    expect(await anchorName(segment(page, 'ae-seg-a'))).toBe('none');
    // and back
    await page.getByTestId('ae-seg-a').click();
    await expect.poll(async () => near(await beforeRect(control), await rectOf(segment(page, 'ae-seg-a'))), { timeout: 10_000 }).toBe(true);
  });

  test('moves at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const control = page.getByTestId('ae-seg');
    expect(await control.evaluate(el => parseFloat(getComputedStyle(el, '::before').transitionDuration))).toBe(0);
    await page.getByTestId('ae-seg-b').click();
    expect(near(await beforeRect(control), await rectOf(segment(page, 'ae-seg-b')))).toBe(true);
  });

  test('leaves the selected segment transparent while it draws its surface', async ({ page }) => {
    const selected = segment(page, 'ae-seg-a');
    expect(await ownSurface(selected)).toEqual({ bg: TRANSPARENT, shadow: 'none' });
    const surface = await getSegmentSurface(selected);
    expect(surface.indicator).toBe(true);
    expect(surface.bg).not.toBe(TRANSPARENT);
    expect(surface.shadow).not.toBe('none');
    // the text stays above the indicator: the segment is positioned and comes after it
    expect(await selected.evaluate(el => getComputedStyle(el).position)).toBe('relative');
  });

  test('draws nothing when no segment is selected', async ({ page }) => {
    const rect = await beforeRect(page.getByTestId('ae-seg-none'));
    expect(rect === null || rect.width * rect.height === 0).toBe(true);
    await page.getByTestId('ae-seg-none-a').click();
    await expect.poll(async () => near(await beforeRect(page.getByTestId('ae-seg-none')), await rectOf(segment(page, 'ae-seg-none-a'))), { timeout: 10_000 }).toBe(true);
  });

  test('lets a segment with its own appearance, or a disabled one, paint its own surface', async ({ page }) => {
    for (const [control, id] of [['ae-seg-own', 'ae-seg-own-c'], ['ae-seg-off', 'ae-seg-off-b']]) {
      const selected = segment(page, id);
      expect(await anchorName(selected)).toBe('none');
      expect((await ownSurface(selected)).bg).not.toBe(TRANSPARENT);
      const rect = await beforeRect(page.getByTestId(control));
      expect(rect === null || rect.width * rect.height === 0).toBe(true);
    }
    // a segment with the control's look takes the indicator again
    await page.getByTestId('ae-seg-own-a').click();
    await expect.poll(async () => near(await beforeRect(page.getByTestId('ae-seg-own')), await rectOf(segment(page, 'ae-seg-own-a'))), { timeout: 10_000 }).toBe(true);
    expect((await ownSurface(segment(page, 'ae-seg-own-a'))).bg).toBe(TRANSPARENT);
  });

  test('is not drawn on a skeleton control', async ({ page }) => {
    expect(await beforeRect(page.getByTestId('seg-skeleton'))).toBeNull();
    expect(await anchorName(segment(page, 'seg-skeleton-a'))).toBe('none');
  });

  test('has the corners of the segment at every size and shape', async ({ page }) => {
    const pairs = [
      ...['xs', 'sm', 'md', 'lg', 'xl'].map(size => [`seg-${size}`, `seg-${size}-a`]),
      ['ae-seg-pill', 'ae-seg-pill-b'],
      ['ae-seg-sharp', 'ae-seg-sharp-b'],
    ];
    for (const [control, id] of pairs) {
      const selected = segment(page, id);
      const surface = await getSegmentSurface(selected);
      expect(surface.indicator, control).toBe(true);
      const own = await selected.evaluate(el => getComputedStyle(el).borderTopLeftRadius);
      expect(Math.abs(parseFloat(surface.radius) - parseFloat(own)), `${control}: ${surface.radius} vs ${own}`).toBeLessThan(0.05);
      expect(near(await beforeRect(page.getByTestId(control)), await rectOf(selected)), control).toBe(true);
    }
  });

  test('paints the colors the selected segment painted, for every appearance and variant in both schemes', async ({ page }) => {
    const mismatches = await page.evaluate(() => {
      const controls = Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="seg-grid-"].vane-segmented-control'));
      const rows = controls.map(control => {
        const item = Array.from(control.querySelectorAll<HTMLElement>('.vane-segmented-control-item'))
          .find(el => el.querySelector('input')?.checked)!;
        const before = getComputedStyle(control, '::before');
        return {
          id: control.dataset.testid!,
          item,
          anchor: getComputedStyle(item).getPropertyValue('anchor-name').trim() === '--vane-segment',
          drawn: { bg: before.backgroundColor, shadow: before.boxShadow },
          corners: Array.from(item.classList).filter(c => c.startsWith('rounded')),
        };
      });
      // a segment whose corners differ from the control's is not the anchor: it paints itself
      // (with its color transition off, so the colors read are the end ones)
      for (const row of rows) {
        row.item.style.transition = 'none';
        row.item.classList.remove(...row.corners);
      }
      const out = rows.flatMap(row => {
        const own = getComputedStyle(row.item);
        const painted = { bg: own.backgroundColor, shadow: own.boxShadow };
        if (!row.anchor) return [`${row.id}: no indicator`];
        return row.drawn.bg === painted.bg && row.drawn.shadow === painted.shadow
          ? [] : [`${row.id}: ${JSON.stringify(row.drawn)} vs ${JSON.stringify(painted)}`];
      });
      for (const row of rows) {
        row.item.classList.add(...row.corners);
        row.item.style.transition = '';
      }
      return out;
    });
    expect(mismatches).toEqual([]);
    expect(await page.locator('[data-testid^="seg-grid-"].vane-segmented-control').count()).toBe(48);
  });
});

/** The NavLink's tint as the pill paints it: the background of the link's own ::before */
const pillTint = (link: Locator) => link.evaluate(el => getComputedStyle(el, '::before').backgroundColor);

/** What the link paints itself in its present state without `glide` (its color transition off) */
const ownLook = (link: Locator) => link.evaluate(el => {
  const container = el.parentElement!;
  el.style.transition = 'none';
  container.classList.remove('vane-glide');
  const style = getComputedStyle(el);
  const look = { bg: style.backgroundColor, shadow: style.boxShadow, outline: style.outlineStyle };
  container.classList.add('vane-glide');
  // settle the glide look before the transition comes back, so the link does not fade to it
  void getComputedStyle(el).backgroundColor;
  el.style.transition = '';
  return look;
});

const noPill = (rect: Rect | null) => rect === null || rect.width * rect.height === 0;

/** Ends the running transitions (the pill's move, the tints' fades), so a read sees where the
 *  pill and its tint settle and not a frame of the way there */
const settle = (page: Page) => page.evaluate(() => {
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSTransition) animation.finish();
  }
});

/** Moves the pointer to the middle of an element without Playwright's actionability checks, so
 *  it reaches a disabled link as a mouse does, whatever the link's pointer-events */
const pointAt = async (page: Page, locator: Locator) => {
  await locator.scrollIntoViewIfNeeded();
  const box = (await locator.boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(at.x, at.y);
  return at;
};

/** What a reader sees on a glide link: the surfaces behind it (its container and up, over white),
 *  the pill drawn under it (the link's own ::before) and the link's own background, and its label's
 *  color over that, as rgb triples */
const paintUnder = (link: Locator) => link.evaluate((el) => {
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
  for (let at: Element | null = el.parentElement; at; at = at.parentElement) {
    const bg = toRgba(getComputedStyle(at).backgroundColor);
    if (bg[3] > 0) layers.push(bg);
    if (bg[3] >= 1) break;
  }
  const surface = layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]);
  const pill = over(toRgba(getComputedStyle(el, '::before').backgroundColor), surface);
  const paint = over(toRgba(getComputedStyle(el).backgroundColor), pill);
  const label = el.querySelector('.vane-nav-link-label') ?? el;
  const text = over(toRgba(getComputedStyle(label).color), paint);
  return { paint: paint.slice(0, 3).map(Math.round), text: text.slice(0, 3).map(Math.round) };
});

const luminance = ([r, g, b]: number[]) => {
  const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};
const rgb = (c: number[]) => `rgb(${c.join(', ')})`;

/** Every pressable item paints a pressed step at least this far (contrast ratio) past its hover */
const MIN_PRESS_STEP = 1.06;

test.describe('glide pill', () => {
  test.beforeEach(async ({ page }) => {
    await page.mouse.move(0, 0);
  });

  test('rests on the current link in the tint the link paints itself, also dark and on a fill', async ({ page }) => {
    for (const [container, id] of [
      ['ae-glide-col', 'ae-glide-col-settings'],
      ['ae-glide-dark', 'ae-glide-dark-inbox'],
      ['ae-glide-fill', 'ae-glide-fill-a'],
    ]) {
      const link = page.getByTestId(id);
      expect(near(await beforeRect(page.getByTestId(container)), await rectOf(link)), container).toBe(true);
      const tint = await pillTint(link);
      expect(tint, container).not.toBe(TRANSPARENT);
      expect(tint, container).toBe((await ownLook(link)).bg);
      // the link's own tint is cleared, so it is drawn once
      expect(await link.evaluate(el => getComputedStyle(el).backgroundColor), container).toBe(TRANSPARENT);
    }
  });

  test('follows the pointer, with the hover tint of each link, and goes back to the current link', async ({ page }) => {
    const container = page.getByTestId('ae-glide-col');
    const transition = await container.evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return { property: style.transitionProperty, duration: parseFloat(style.transitionDuration) };
    });
    expect(transition.property).toContain('top');
    expect(transition.duration).toBeGreaterThan(0);

    const current = page.getByTestId('ae-glide-col-settings');
    const restTint = await pillTint(current);
    const profile = page.getByTestId('ae-glide-col-profile');
    await profile.hover();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(profile)), { timeout: 10_000 }).toBe(true);
    const hoverTint = await pillTint(profile);
    expect(hoverTint).not.toBe(TRANSPARENT);
    // a danger link keeps its own color
    expect(hoverTint).not.toBe(restTint);
    expect(hoverTint).toBe((await ownLook(profile)).bg);
    expect(await profile.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(TRANSPARENT);

    // the current link hovered shows its own (pressed) tint
    await current.hover();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(current)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(current)).toBe((await ownLook(current)).bg);

    await page.getByTestId('ae-glide-col-home').hover();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(page.getByTestId('ae-glide-col-home'))), { timeout: 10_000 }).toBe(true);
    await page.mouse.move(0, 0);
    await expect.poll(async () => near(await beforeRect(container), await rectOf(current)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(current)).toBe(restTint);
  });

  test('follows keyboard focus, skips a disabled link, and keeps the focus ring', async ({ page }) => {
    const container = page.getByTestId('ae-glide-col');
    const profile = page.getByTestId('ae-glide-col-profile');
    await profile.hover();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(profile)), { timeout: 10_000 }).toBe(true);
    const hoverTint = await pillTint(profile);
    await page.mouse.move(0, 0);

    await page.getByTestId('ae-glide-col-home').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(profile).toBeFocused();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(profile)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(profile)).toBe(hoverTint);
    expect(await profile.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('solid');

    // the disabled link takes focus but not the pill: it rests on the current link again
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('ae-glide-col-help')).toBeFocused();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(page.getByTestId('ae-glide-col-settings'))), { timeout: 10_000 }).toBe(true);
  });

  test('is hidden when no link is hovered and none is current', async ({ page }) => {
    const container = page.getByTestId('ae-glide-none');
    expect(noPill(await beforeRect(container))).toBe(true);
    const two = page.getByTestId('ae-glide-none-two');
    await two.hover();
    await expect.poll(async () => near(await beforeRect(container), await rectOf(two)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(two)).toBe((await ownLook(two)).bg);
    await page.mouse.move(0, 0);
    // it stays while the tint fades out, then goes (the tint can still be fading when the pill goes)
    await expect.poll(async () => noPill(await beforeRect(container)), { timeout: 10_000 }).toBe(true);
    await expect.poll(() => pillTint(two)).toBe(TRANSPARENT);
  });

  test('keeps the rails and bars of the links, and a current ghost link keeps no tint', async ({ page }) => {
    for (const [container, id] of [['ae-glide-rail', 'ae-glide-rail-concepts'], ['ae-glide-tabs', 'ae-glide-tabs-docs']]) {
      const link = page.getByTestId(id);
      const own = await ownLook(link);
      expect(own.shadow, id).not.toBe('none');
      expect(await link.evaluate(el => getComputedStyle(el).boxShadow), id).toBe(own.shadow);
      expect(near(await beforeRect(page.getByTestId(container)), await rectOf(link)), id).toBe(true);
      expect(await pillTint(link), id).toBe(own.bg);
    }
    const tab = page.getByTestId('ae-glide-tabs-api');
    await tab.hover();
    await expect.poll(async () => near(await beforeRect(page.getByTestId('ae-glide-tabs')), await rectOf(tab)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(tab)).not.toBe(TRANSPARENT);
    expect(await pillTint(tab)).toBe((await ownLook(tab)).bg);
  });

  test('keeps its anchor on a link while a Tooltip on that link is open', async ({ page }) => {
    const link = page.getByTestId('ae-glide-none-three');
    await link.hover();
    await expect(page.getByTestId('ae-glide-tooltip')).toBeVisible();
    const names = await link.evaluate(el => getComputedStyle(el).getPropertyValue('anchor-name').split(',').map(n => n.trim()));
    expect(names).toContain('--vane-glide');
    expect(names.length).toBeGreaterThan(1);
    await expect.poll(async () => near(await beforeRect(page.getByTestId('ae-glide-none')), await rectOf(link)), { timeout: 10_000 }).toBe(true);
    expect(await pillTint(link)).not.toBe(TRANSPARENT);
  });

  test('moves at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const container = page.getByTestId('ae-glide-col');
    expect(await container.evaluate(el => parseFloat(getComputedStyle(el, '::before').transitionDuration))).toBe(0);
    const home = page.getByTestId('ae-glide-col-home');
    await home.hover();
    expect(near(await beforeRect(container), await rectOf(home))).toBe(true);
  });

  test('is not drawn on a skeleton container', async ({ page }) => {
    expect(await beforeRect(page.getByTestId('ae-glide-skeleton'))).toBeNull();
  });

  // A disabled link takes the pointer (it shows not-allowed) but not the pill: the pill stays on
  // the current link, in its tint, whether the pointer comes from outside or from another link.
  test('stays on the current link while the pointer is over a disabled one, which shows not-allowed', async ({ page }) => {
    test.skip(!(await page.evaluate(() => CSS.supports('anchor-name', '--a'))), 'this engine has no anchor positioning, so no pill');
    for (const [containerId, currentId, otherId, disabledId] of [
      ['ae-glide-col', 'ae-glide-col-settings', 'ae-glide-col-profile', 'ae-glide-col-help'],
      ['ae-glide-row', 'ae-glide-row-overview', 'ae-glide-row-usage', 'ae-glide-row-archive'],
    ]) {
      const container = page.getByTestId(containerId);
      const current = page.getByTestId(currentId);
      const disabled = page.getByTestId(disabledId);
      await page.mouse.move(0, 0);
      await settle(page);
      expect(near(await beforeRect(container), await rectOf(current)), `${containerId} at rest`).toBe(true);
      const restTint = await pillTint(current);
      expect(restTint, containerId).not.toBe(TRANSPARENT);

      for (const from of [null, otherId]) {
        const how = `${disabledId}, the pointer coming from ${from ?? 'outside'}`;
        if (from) {
          await pointAt(page, page.getByTestId(from));
          await settle(page);
          expect(near(await beforeRect(container), await rectOf(page.getByTestId(from))), `on ${from} first`).toBe(true);
        }
        const at = await pointAt(page, disabled);
        await settle(page);
        // the pointer reaches the disabled link and shows not-allowed over it
        const hit = await page.evaluate(({ x, y, id }) => {
          const el = document.elementFromPoint(x, y);
          return { onLink: !!el?.closest(`[data-testid="${id}"]`), cursor: el ? getComputedStyle(el).cursor : '' };
        }, { x: at.x, y: at.y, id: disabledId });
        expect(hit, how).toEqual({ onLink: true, cursor: 'not-allowed' });
        expect(await disabled.evaluate(el => el.matches(':hover')), how).toBe(true);
        // the pill rests on the current link, in the tint it has at rest, and the disabled link paints none
        expect(near(await beforeRect(container), await rectOf(current)), how).toBe(true);
        expect(near(await beforeRect(container), await rectOf(disabled)), how).toBe(false);
        expect(await pillTint(current), how).toBe(restTint);
        expect(await pillTint(disabled), how).toBe(TRANSPARENT);
      }
      await page.mouse.move(0, 0);
    }
  });

  // A pressed link: the pill paints the link's pressed step, past its hover tint and on in the same
  // direction from rest, at least MIN_PRESS_STEP from the hover, with the label at 4.5:1 on both,
  // in a Col and a Row, on the page, on a dark Card and on a fill.
  test('paints the pressed step under a pressed link, past its hover tint, with the text at 4.5:1', async ({ page }) => {
    test.skip(!(await page.evaluate(() => CSS.supports('anchor-name', '--a'))), 'this engine has no anchor positioning, so no pill');
    for (const [containerId, id] of [
      ['ae-glide-col', 'ae-glide-col-profile'], // a danger link in a Col, on the page
      ['ae-glide-row', 'ae-glide-row-usage'], // a Row
      ['ae-glide-tabs', 'ae-glide-tabs-api'], // a ghost tab in a Row
      ['ae-glide-dark', 'ae-glide-dark-sent'], // on a dark Card
      ['ae-glide-fill', 'ae-glide-fill-b'], // on a filled Card
    ]) {
      const container = page.getByTestId(containerId);
      const link = page.getByTestId(id);
      await page.mouse.move(0, 0);
      await settle(page);
      const rest = await paintUnder(link);

      await pointAt(page, link);
      await settle(page);
      expect(near(await beforeRect(container), await rectOf(link)), `${id} hovered`).toBe(true);
      const hover = await paintUnder(link);

      await page.mouse.down();
      await settle(page);
      expect(await link.evaluate(el => el.matches(':active')), `${id} pressed`).toBe(true);
      expect(near(await beforeRect(container), await rectOf(link)), `${id} pressed`).toBe(true);
      const pressed = await paintUnder(link);
      const pressedTint = await pillTint(link);
      const ownPressed = (await ownLook(link)).bg;
      // let go away from the link, so no click follows its href
      await page.mouse.move(0, 0);
      await page.mouse.up();

      const paints = `${id}: rest ${rgb(rest.paint)}, hover ${rgb(hover.paint)}, pressed ${rgb(pressed.paint)}`;
      expect(rgb(hover.paint), `a hover tint, ${paints}`).not.toBe(rgb(rest.paint));
      const towards = Math.sign(luminance(hover.paint) - luminance(rest.paint));
      expect(Math.sign(luminance(pressed.paint) - luminance(hover.paint)), `the press goes on from the hover, away from rest: ${paints}`).toBe(towards);
      expect(contrast(hover.paint, pressed.paint), `the press is a step past the hover: ${paints}`).toBeGreaterThanOrEqual(MIN_PRESS_STEP);
      // the pill paints what the link paints itself when pressed
      expect(pressedTint, id).toBe(ownPressed);
      for (const [state, look] of [['hover', hover], ['pressed', pressed]] as const) {
        expect(contrast(look.text, look.paint), `${id} ${state}: ${rgb(look.text)} on ${rgb(look.paint)}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

test.describe('squircle shape', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!(await page.evaluate(() => CSS.supports('corner-shape', 'squircle'))), 'this engine has no corner-shape');
  });

  /** Radius and shape of one corner, of the element or of one of its pseudo-elements */
  const corner = (locator: Locator, pseudo: string | null = null, side = 'top-left') =>
    locator.evaluate((el, [p, s]) => {
      const style = getComputedStyle(el, p);
      return { radius: parseFloat(style.getPropertyValue(`border-${s}-radius`)), shape: style.getPropertyValue(`corner-${s}-shape`) };
    }, [pseudo, side] as const).then(c => ({ ...c, shape: SHAPE_KEYWORDS[c.shape] ?? c.shape }));
  /** Engines report a corner shape either as its keyword or as the superellipse() it stands for */
  const SHAPE_KEYWORDS: Record<string, string> = { round: 'superellipse(1)', squircle: 'superellipse(2)' };
  const SQUIRCLE = 'superellipse(2)';
  const ROUND = 'superellipse(1)';

  test('a squircle Button and Card take 2.4x the rounded radius, with squircle corners', async ({ page }) => {
    for (const [squircle, rounded] of [['ae-sq-button', 'ae-sq-button-rounded'], ['ae-sq-card', 'ae-sq-card-rounded']]) {
      const own = await corner(page.getByTestId(squircle));
      const base = await corner(page.getByTestId(rounded));
      expect(base.shape, rounded).toBe(ROUND);
      expect(own.shape, squircle).toBe(SQUIRCLE);
      expect(own.radius, squircle).toBeCloseTo(base.radius * 2.4, 1);
    }
    // a md Card: 12px rounded, so 28.8px as a squircle
    expect((await corner(page.getByTestId('ae-sq-card'))).radius).toBeCloseTo(28.8, 1);
  });

  test('--br-scale reaches the squircle radius', async ({ page }) => {
    const base = await corner(page.getByTestId('ae-sq-card'));
    expect((await corner(page.getByTestId('ae-sq-card-scale-2'))).radius).toBeCloseTo(base.radius * 2, 1);
  });

  test('every control with a shape draws squircle corners, the Switch thumb too', async ({ page }) => {
    for (const id of ['ae-sq-input', 'ae-sq-checkbox', 'ae-sq-switch', 'ae-sq-badge', 'ae-sq-avatar']) {
      const { radius, shape } = await corner(page.getByTestId(id));
      expect(shape, id).toBe(SQUIRCLE);
      expect(radius, id).toBeGreaterThan(0);
      expect(radius, id).toBeLessThan(100);
    }
    const thumb = page.getByTestId('ae-sq-switch').locator('xpath=..').locator('.vane-switch-thumb');
    expect((await corner(thumb)).shape).toBe(SQUIRCLE);
  });

  test('an Img on the edge of a squircle Card takes its squircle corners there', async ({ page }) => {
    const card = await corner(page.getByTestId('ae-sq-media'));
    const img = page.getByTestId('ae-sq-media-img');
    for (const side of ['top-left', 'top-right']) {
      const own = await corner(img, null, side);
      expect(own.shape, side).toBe(SQUIRCLE);
      expect(own.radius, side).toBeCloseTo(card.radius - 1, 1);
    }
    expect((await corner(img, null, 'bottom-left')).radius).toBe(0);
  });

  test('a squircle Select opens a squircle list', async ({ page }) => {
    test.skip(!(await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'))), 'this engine draws the native picker');
    const select = page.getByTestId('ae-sq-select');
    const picker = await corner(select, '::picker(select)');
    expect(picker.shape).toBe(SQUIRCLE);
    // the sm list of the default Menu (10px), as a squircle
    expect(picker.radius).toBeCloseTo(24, 1);
    const option = await corner(select.locator('option').first());
    expect(option.shape).toBe(SQUIRCLE);
    // concentric: the list's squircle corners less its 6px padding and 1px border
    expect(option.radius).toBeCloseTo(24 - 7, 1);
  });

  test('the SegmentedControl indicator and the glide pill draw the corners of their segment or link', async ({ page }) => {
    const seg = segment(page, 'ae-sq-seg-a');
    expect(await ownSurface(seg)).toMatchObject({ bg: TRANSPARENT });
    const indicator = await corner(page.getByTestId('ae-sq-seg'), '::before');
    const own = await corner(seg);
    expect(own.shape).toBe(SQUIRCLE);
    expect(indicator.shape).toBe(SQUIRCLE);
    expect(indicator.radius).toBeCloseTo(own.radius, 1);
    // the track's squircle corners less its padding
    const track = page.getByTestId('ae-sq-seg');
    const inset = await track.evaluate(el => parseFloat(getComputedStyle(el).paddingTop));
    expect(own.radius).toBeCloseTo((await corner(track)).radius - inset, 1);

    const link = page.getByTestId('ae-sq-glide-a');
    const painter = await corner(link, '::before');
    expect(painter.shape).toBe(SQUIRCLE);
    expect(painter.radius).toBeCloseTo((await corner(link)).radius, 1);
  });
});
