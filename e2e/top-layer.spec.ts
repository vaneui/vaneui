import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CompositionFixtures', 'TopLayerFixtures'] });

// Top layer (fixtures: TopLayerFixtures in e2e/fixtures/test-fixtures.tsx). An open Popup, Menu or
// Modal is a manual popover in the browser's top layer: no z-index on the page covers it, and an
// ancestor that clips or holds fixed elements does not cut it off.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="top-layer-section"]');
});

/** The topmost element that takes the pointer at the centre of `box`, shifted by (dx, dy). */
async function hitAt(page: Page, locator: Locator, dx = 0, dy = 0): Promise<string | null> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('no box');
  return page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el?.closest('[data-testid]')?.getAttribute('data-testid') ?? null;
  }, { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2 + dy });
}

const isPopoverOpen = (locator: Locator) => locator.evaluate(el => el.matches(':popover-open'));

test.describe('Popup in the top layer', () => {
  test('shows above an element with the highest z-index', async ({ page }) => {
    await page.getByTestId('tl-cover-anchor').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-cover-anchor').click();
    const popup = page.getByTestId('tl-cover-popup');
    await expect(popup).toBeVisible();
    expect(await isPopoverOpen(popup)).toBe(true);
    // the popup sits over the cover strip above its anchor
    const popupBox = (await popup.boundingBox())!;
    const coverBox = (await page.getByTestId('tl-cover').boundingBox())!;
    expect(popupBox.y + popupBox.height).toBeGreaterThan(coverBox.y);
    expect(await hitAt(page, popup)).toBe('tl-cover-popup');
  });

  test('is not clipped by an ancestor with overflow hidden and a transform', async ({ page }) => {
    await page.getByTestId('tl-clip-anchor').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-clip-anchor').click();
    const popup = page.getByTestId('tl-clip-popup');
    await expect(popup).toBeVisible();
    const popupBox = (await popup.boundingBox())!;
    const clipBox = (await page.getByTestId('tl-clip').boundingBox())!;
    // the popup reaches past the bottom of the 48px box, and that part takes the pointer
    expect(popupBox.y + popupBox.height).toBeGreaterThan(clipBox.y + clipBox.height + 20);
    expect(await hitAt(page, popup, 0, popupBox.height / 2 - 8)).toBe('tl-clip-popup');
    // placed under its anchor, as anywhere else
    const anchorBox = (await page.getByTestId('tl-clip-anchor').boundingBox())!;
    expect(Math.abs(popupBox.x - anchorBox.x)).toBeLessThan(1);
    expect(popupBox.y).toBeGreaterThanOrEqual(anchorBox.y + anchorBox.height);
  });

  test('keeps its own box: none of the browser popover look leaks in', async ({ page }) => {
    await page.getByTestId('tl-cover-anchor').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-cover-anchor').click();
    const popup = page.getByTestId('tl-cover-popup');
    await expect(popup).toBeVisible();
    expect(await getStyle(popup, 'border-top-width')).toBe('1px');
    expect(await getStyle(popup, 'overflow-x')).toBe('visible');
    expect(parseFloat(await getStyle(popup, 'padding-top'))).toBeGreaterThan(4);
    // as wide as its content, not stretched or centred in the window
    const box = (await popup.boundingBox())!;
    expect(box.width).toBeLessThan(page.viewportSize()!.width / 2);
  });
});

test.describe('Modal in the top layer', () => {
  test('covers the whole window and stays above the highest z-index', async ({ page }) => {
    await page.getByTestId('tl-modal-open').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-modal-open').click();
    const overlay = page.getByTestId('tl-modal-overlay');
    await expect(page.getByTestId('tl-modal')).toBeVisible();
    expect(await isPopoverOpen(overlay)).toBe(true);
    const box = (await overlay.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(box.x).toBe(0);
    expect(box.y).toBe(0);
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(viewport.width - 20);
    expect(Math.round(box.height)).toBe(viewport.height);
    // the cover strip is under the backdrop
    await page.getByTestId('tl-cover').evaluate(el => el.scrollIntoView({ block: 'center' }));
    const coverBox = (await page.getByTestId('tl-cover').boundingBox())!;
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-testid]')?.getAttribute('data-testid'),
      { x: coverBox.x + 5, y: coverBox.y + coverBox.height / 2 });
    expect(hit).not.toBe('tl-cover');
  });

  test('a menu opened in the modal shows above the modal and takes clicks', async ({ page }) => {
    await page.getByTestId('tl-modal-open').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-modal-open').click();
    await page.getByTestId('tl-modal-menu-trigger').click();
    const item = page.getByTestId('tl-modal-menu-item');
    await expect(item).toBeVisible();
    expect(await hitAt(page, item)).toBe('tl-modal-menu-item');
    const inTopLayer = await page.evaluate(() => {
      const overlay = document.querySelector('[data-testid="tl-modal-overlay"]')!;
      const popup = document.querySelector('[data-testid="tl-modal-menu-item"]')!.closest('.vane-popup')!;
      return [overlay.matches(':popover-open'), popup.matches(':popover-open')];
    });
    expect(inTopLayer).toEqual([true, true]);
  });
});

test.describe('Overlay rendered in place', () => {
  // U-5: in the top layer an absolute element is placed against the viewport, so the scoped scrim
  // covered the top of the page and nothing appeared on its card
  test('an absolute Overlay covers its card and stays out of the top layer', async ({ page }) => {
    const card = page.getByTestId('tl-scoped-card');
    await card.scrollIntoViewIfNeeded();
    await page.getByTestId('tl-scoped-open').click();
    const overlay = page.getByTestId('tl-scoped-overlay');
    await expect(overlay).toBeVisible();
    expect(await isPopoverOpen(overlay)).toBe(false);

    const o = (await overlay.boundingBox())!;
    const c = (await card.boundingBox())!;
    // the card's padding box: inside its border, all of it
    expect(o.x).toBeGreaterThanOrEqual(c.x);
    expect(o.y).toBeGreaterThanOrEqual(c.y);
    expect(o.x + o.width).toBeLessThanOrEqual(c.x + c.width);
    expect(o.y + o.height).toBeLessThanOrEqual(c.y + c.height);
    expect(o.width).toBeGreaterThan(c.width - 4);
    expect(o.height).toBeGreaterThan(c.height - 4);
    expect(await hitAt(page, card)).toBe('tl-scoped-overlay');

    // still a layer of its own for Escape
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
  });

  test('a fixed Overlay rendered in place still covers the screen from the top layer', async ({ page }) => {
    await page.getByTestId('tl-inplace-open').scrollIntoViewIfNeeded();
    await page.getByTestId('tl-inplace-open').click();
    const overlay = page.getByTestId('tl-inplace-overlay');
    await expect(overlay).toBeVisible();
    expect(await isPopoverOpen(overlay)).toBe(true);
    const box = (await overlay.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
  });
});

test.describe('Focus after a press outside', () => {
  test('closing the Tooltip open since page load does not scroll the page back to its trigger', async ({ page }) => {
    // cc-tooltip-anchor's Tooltip opens with the page (defaultOpen), far above this section. A press
    // on something that takes no focus closes it. Focus was never on the trigger or in the tooltip,
    // so it stays where the press left it and the page does not move to the trigger.
    const cover = page.getByTestId('tl-cover');
    await cover.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(1000);
    await cover.click();
    // closed: the trigger is no longer described by it
    await expect(page.getByTestId('cc-tooltip-anchor')).not.toHaveAttribute('aria-describedby', /./);
    await expect(page.getByTestId('cc-tooltip-anchor')).not.toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });
});
