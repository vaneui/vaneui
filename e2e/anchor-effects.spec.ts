import { test, expect, getSegmentSurface, TRANSPARENT, type Locator, type Page } from './base';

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

/** The control's ::before (the indicator) as a rect in page coordinates, or null when it is not drawn */
const indicatorRect = (control: Locator) => control.evaluate((el): Rect | null => {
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
    expect(near(await indicatorRect(control), await rectOf(segment(page, 'ae-seg-a')))).toBe(true);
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
    await expect.poll(async () => near(await indicatorRect(control), await rectOf(target)), { timeout: 10_000 }).toBe(true);
    expect(await anchorName(target)).toBe('--vane-segment');
    expect(await anchorName(segment(page, 'ae-seg-a'))).toBe('none');
    // and back
    await page.getByTestId('ae-seg-a').click();
    await expect.poll(async () => near(await indicatorRect(control), await rectOf(segment(page, 'ae-seg-a'))), { timeout: 10_000 }).toBe(true);
  });

  test('moves at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const control = page.getByTestId('ae-seg');
    expect(await control.evaluate(el => parseFloat(getComputedStyle(el, '::before').transitionDuration))).toBe(0);
    await page.getByTestId('ae-seg-b').click();
    expect(near(await indicatorRect(control), await rectOf(segment(page, 'ae-seg-b')))).toBe(true);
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
    const rect = await indicatorRect(page.getByTestId('ae-seg-none'));
    expect(rect === null || rect.width * rect.height === 0).toBe(true);
    await page.getByTestId('ae-seg-none-a').click();
    await expect.poll(async () => near(await indicatorRect(page.getByTestId('ae-seg-none')), await rectOf(segment(page, 'ae-seg-none-a'))), { timeout: 10_000 }).toBe(true);
  });

  test('lets a segment with its own appearance, or a disabled one, paint its own surface', async ({ page }) => {
    for (const [control, id] of [['ae-seg-own', 'ae-seg-own-c'], ['ae-seg-off', 'ae-seg-off-b']]) {
      const selected = segment(page, id);
      expect(await anchorName(selected)).toBe('none');
      expect((await ownSurface(selected)).bg).not.toBe(TRANSPARENT);
      const rect = await indicatorRect(page.getByTestId(control));
      expect(rect === null || rect.width * rect.height === 0).toBe(true);
    }
    // a segment with the control's look takes the indicator again
    await page.getByTestId('ae-seg-own-a').click();
    await expect.poll(async () => near(await indicatorRect(page.getByTestId('ae-seg-own')), await rectOf(segment(page, 'ae-seg-own-a'))), { timeout: 10_000 }).toBe(true);
    expect((await ownSurface(segment(page, 'ae-seg-own-a'))).bg).toBe(TRANSPARENT);
  });

  test('is not drawn on a skeleton control', async ({ page }) => {
    expect(await indicatorRect(page.getByTestId('seg-skeleton'))).toBeNull();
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
      expect(near(await indicatorRect(page.getByTestId(control)), await rectOf(selected)), control).toBe(true);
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
