import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['GridFixtures'] });

// Desktop-first ramps with a tablet intermediate: grids step down across the desktop / tablet
// (≤1024px) / mobile (≤768px) tiers (Grid6: 6 → 4 → 2, Grid4: 4 → 2). `noCollapse` keeps the
// count, `autoFit` lays out by the grid's own width.

async function columnCount(page: Page, testid: string): Promise<number> {
  return page.locator(`[data-testid="${testid}"]`).evaluate((el) => {
    // an auto-fit track with no item collapses to 0px
    return getComputedStyle(el).gridTemplateColumns.split(' ').filter((t) => t && t !== '0px').length;
  });
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="grid-section"]');
});

test.describe('Grid column counts', () => {
  test('full column counts on desktop (>1024px)', async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 800 });
    expect(await columnCount(page, 'grid4')).toBe(4);
    expect(await columnCount(page, 'grid6')).toBe(6);
  });

  test('intermediate column counts on tablet (≤1024px)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    expect(await columnCount(page, 'grid4')).toBe(2);
    expect(await columnCount(page, 'grid6')).toBe(4);
  });

  test('collapses on mobile (≤768px)', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 700 });
    expect(await columnCount(page, 'grid4')).toBe(2);
    expect(await columnCount(page, 'grid6')).toBe(2);
  });
});

test.describe('noCollapse', () => {
  for (const width of [1300, 900, 600]) {
    test(`keeps 3 columns at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      expect(await columnCount(page, 'grid3-no-collapse')).toBe(3);
    });
  }
});

test.describe('autoFit', () => {
  // 12rem columns with a 16px gap: 1 in 150px (narrower than one column, no overflow),
  // 2 in 600px, and 4 in 1000px, where 5 would fit but a Grid4 stops at 4.
  for (const viewport of [1300, 600]) {
    test(`fits the columns to the grid's own width at a ${viewport}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width: viewport, height: 800 });
      expect(await columnCount(page, 'grid4-fit-150')).toBe(1);
      expect(await columnCount(page, 'grid4-fit-600')).toBe(2);
      expect(await columnCount(page, 'grid4-fit-1000')).toBe(4);
    });
  }

  test('a narrow grid keeps its one column inside its box', async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 800 });
    const grid = page.getByTestId('grid4-fit-150');
    const overflow = await grid.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBe(0);
  });

  test('--grid-min sets the narrowest column, and the grid still stops at its count', async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 800 });
    // 6rem in 600px would allow 5; a Grid4 shows 4
    expect(await columnCount(page, 'grid4-fit-600-min')).toBe(4);
  });
});
