import { test, expect, getBg, getStyle, TRANSPARENT } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['idle-bg-section', 'variant-inherit', 'menu-section'] });

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid]');
});

// ── Idle background transparency ──

test.describe('NavLink idle background', () => {
  test('outline danger NavLink has transparent idle bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="navlink-idle-danger"]'));
    expect(bg).toBe(TRANSPARENT);
  });

  test('filled danger NavLink has transparent idle bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="navlink-idle-danger-filled"]'));
    expect(bg).toBe(TRANSPARENT);
  });
});

test.describe('NavLink active background', () => {
  test('active outline danger NavLink has non-transparent bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="navlink-active-danger"]'));
    expect(bg).not.toBe(TRANSPARENT);
  });

  test('active filled danger NavLink has non-transparent bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="navlink-active-danger-filled"]'));
    expect(bg).not.toBe(TRANSPARENT);
  });
});

// A phone navigation menu built from MenuItems marks its page with aria-current="page", and it looked
// like every other item: MenuItem had no style for it, only for aria-selected (G-1).
test.describe('MenuItem marked as the current page', () => {
  test('takes the tint and the weight of an active NavLink', async ({ page }) => {
    const current = page.locator('[data-testid="menu-item-current"]');
    const navLink = page.locator('[data-testid="navlink-active-primary"]');
    expect(await getBg(current)).not.toBe(TRANSPARENT);
    expect(await getBg(current)).toBe(await getBg(navLink));
    expect(await getStyle(current, 'font-weight')).toBe('600');
  });

  test('keeps its tint under the pointer', async ({ page }) => {
    const current = page.locator('[data-testid="menu-item-current"]');
    const resting = await getBg(current);
    await current.hover();
    await expect.poll(() => getBg(current)).toBe(resting);
  });

  test('aria-current="false" and no aria-current leave the item plain', async ({ page }) => {
    for (const id of ['menu-item-not-current', 'menu-item-other']) {
      const item = page.locator(`[data-testid="${id}"]`);
      expect(await getBg(item)).toBe(TRANSPARENT);
      expect(await getStyle(item, 'font-weight')).toBe('400');
    }
  });
});

test.describe('MenuItem idle background', () => {
  test('danger MenuItem has transparent idle bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="menu-item-danger"]'));
    expect(bg).toBe(TRANSPARENT);
  });

  test('primary MenuItem has transparent idle bg', async ({ page }) => {
    const bg = await getBg(page.locator('[data-testid="menu-item-primary"]'));
    expect(bg).toBe(TRANSPARENT);
  });
});
