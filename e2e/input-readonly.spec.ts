import { test, expect, getStyle, getColor, getBg, getContrastRatio } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['label-size-section', 'dark-mode-section'] });

// S5: a read-only input reads as not editable and exposes aria-readonly. It paints the muted
// gray of a disabled field instead of fading: a 70% opacity took colored values below 4.5:1, and a
// read-only value is still read.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="ro-input"]');
});

test.describe('Read-only input (S5)', () => {
  test('looks different from the editable input without fading its value', async ({ page }) => {
    const ro = page.locator('[data-testid="ro-input"]');
    const rw = page.locator('[data-testid="rw-input"]');
    expect(await getBg(ro)).not.toBe(await getBg(rw));
    expect(parseFloat(await getStyle(ro, 'opacity'))).toBe(1);
    expect(await getColor(ro)).toBe(await getColor(rw));
    expect(await getContrastRatio(ro, ro)).toBeGreaterThanOrEqual(4.5);
  });

  test('exposes aria-readonly', async ({ page }) => {
    await expect(page.locator('[data-testid="ro-input"]')).toHaveAttribute('aria-readonly', 'true');
    await expect(page.locator('[data-testid="rw-input"]')).not.toHaveAttribute('aria-readonly');
  });
});
