import { test, expect, getStyle } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['img-section', 'inline-align-section'] });

// Without a variant default Img gave every appearance the same border, which only a computed color shows.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="img-section"]');
});

test.describe('Img appearance', () => {
  test('paints a different border for each appearance', async ({ page }) => {
    const border = (testid: string) =>
      getStyle(page.locator(`[data-testid="${testid}"]`), 'border-top-color');

    const [base, success, danger] = await Promise.all([
      border('img-default'),
      border('img-success'),
      border('img-danger'),
    ]);

    expect(success).not.toBe(base);
    expect(danger).not.toBe(base);
    expect(danger).not.toBe(success);
  });

  test('resolves a variant so the appearance can reach the border', async ({ page }) => {
    await expect(page.locator('[data-testid="img-success"]')).toHaveAttribute('data-variant', 'outline');
    await expect(page.locator('[data-testid="img-filled"]')).toHaveAttribute('data-variant', 'filled');
  });

  test('a plain Img stays neutral, emitting neither attribute', async ({ page }) => {
    const el = page.locator('[data-testid="img-default"]');
    await expect(el).not.toHaveAttribute('data-appearance', /.+/);
    await expect(el).not.toHaveAttribute('data-variant', /.+/);
  });
});
