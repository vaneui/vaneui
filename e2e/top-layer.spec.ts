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

// One update opens an Overlay or Modal and a Popup (or Menu) rendered after it in the markup, as a
// scrim behind a dropdown sheet or a dialog with a tip beside its opener. They stack in markup
// order: the Popup is above the Overlay or Modal, its controls take the click, and it stays open.
test.describe('Overlays opened in one update', () => {
  /** The z-index the browser resolved for an element (the stacking context sets it in `--z-index`). */
  const zIndex = async (locator: Locator) => Number(await getStyle(locator, 'z-index'));

  /** A real click at the centre of `target`, wherever the page puts the pointer: no wait for it to be uncovered. */
  async function clickAt(page: Page, target: Locator): Promise<void> {
    const box = (await target.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }

  test('a Popup opened with a scrim rendered before it sits above it and its button takes the click', async ({ page }) => {
    const opener = page.getByTestId('tl-sheet-open');
    await opener.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await opener.click();
    const scrim = page.getByTestId('tl-sheet-scrim');
    const sheet = page.getByTestId('tl-sheet');
    const pick = page.getByTestId('tl-sheet-pick');
    await expect(scrim).toBeVisible();
    await expect(pick).toBeVisible();
    expect(await isPopoverOpen(scrim)).toBe(true);
    expect(await isPopoverOpen(sheet)).toBe(true);
    // soft: the click below shows what a user meets when these fail
    expect.soft(await zIndex(sheet)).toBeGreaterThan(await zIndex(scrim));
    // the pointer over the sheet's button reaches the button, not the scrim
    expect.soft(await hitAt(page, pick)).toBe('tl-sheet-pick');
    await clickAt(page, pick);
    await expect(page.getByTestId('tl-sheet-picks')).toHaveText('1');
    // the press was inside the sheet: it did not close as if clicked outside
    await expect(sheet).toBeVisible();
    await expect(scrim).toBeVisible();
  });

  test('a Popup opened with a Modal rendered before it sits above the dialog and its button takes the click', async ({ page }) => {
    const opener = page.getByTestId('tl-tour-open');
    await opener.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await opener.click();
    const modal = page.getByTestId('tl-tour-modal');
    const tip = page.getByTestId('tl-tour-tip');
    const next = page.getByTestId('tl-tour-next');
    await expect(page.getByRole('dialog', { name: 'Welcome back' })).toBeVisible();
    await expect(next).toBeVisible();
    expect(await isPopoverOpen(modal)).toBe(true);
    expect(await isPopoverOpen(tip)).toBe(true);
    expect.soft(await zIndex(tip)).toBeGreaterThan(await zIndex(modal));
    expect.soft(await hitAt(page, next)).toBe('tl-tour-next');
    await clickAt(page, next);
    await expect(page.getByTestId('tl-tour-steps')).toHaveText('1');
    await expect(tip).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Welcome back' })).toBeVisible();
  });

  test('a Menu opened with a scrim rendered before it sits above it and its item takes the click', async ({ page }) => {
    const trigger = page.getByTestId('tl-sort-open');
    await trigger.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await trigger.click();
    const scrim = page.getByTestId('tl-sort-scrim');
    const item = page.getByTestId('tl-sort-newest');
    await expect(scrim).toBeVisible();
    await expect(item).toBeVisible();
    const menu = page.getByTestId('tl-sort-menu');
    expect(await isPopoverOpen(menu)).toBe(true);
    expect.soft(await zIndex(menu)).toBeGreaterThan(await zIndex(scrim));
    expect.soft(await hitAt(page, item)).toBe('tl-sort-newest');
    await clickAt(page, item);
    await expect(page.getByTestId('tl-sort-picks')).toHaveText('1');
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
