import { test, expect, getBg, TRANSPARENT } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['text-appearance-bg-section', 'label-align-section'] });

// Label, List and ListItem are text: an appearance colors the text only and paints no background.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid]');
});

test.describe('Label appearance background', () => {
  test('outline tertiary Label has transparent background', async ({ page }) => {
    expect(await getBg(page.locator('[data-testid="label-outline-tertiary"]'))).toBe(TRANSPARENT);
  });

  test('filled Label still has transparent background (labels never fill)', async ({ page }) => {
    expect(await getBg(page.locator('[data-testid="label-filled-success"]'))).toBe(TRANSPARENT);
  });
});

test.describe('List appearance background', () => {
  test('tertiary List has transparent background (colors text only)', async ({ page }) => {
    expect(await getBg(page.locator('[data-testid="list-outline-tertiary"]'))).toBe(TRANSPARENT);
  });
});

test.describe('ListItem appearance background', () => {
  test('tertiary ListItem has transparent background (colors text only)', async ({ page }) => {
    expect(await getBg(page.locator('[data-testid="list-item-outline-tertiary"]'))).toBe(TRANSPARENT);
  });
});
