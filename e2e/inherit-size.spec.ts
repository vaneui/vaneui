import { test, expect, getFontSize, getColor, getStyle } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['inherit-size-section', 'inherit-size-titles', 'icon-container-section'] });

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="inherit-size-section"]');
});

test.describe('Font-size inheritance via inheritSize flag', () => {
  test('Link inside Title has same computed font-size as the Title', async ({ page }) => {
    const titleFs = await getFontSize(page.locator('[data-testid="inherit-size-title"]'));
    const linkFs = await getFontSize(page.locator('[data-testid="inherit-size-link"]'));
    expect(linkFs).toBe(titleFs);
  });

  test('Link inside Title keeps link-blue color (different from title)', async ({ page }) => {
    const titleColor = await getColor(page.locator('[data-testid="inherit-size-title"]'));
    const linkColor = await getColor(page.locator('[data-testid="inherit-size-link"]'));
    expect(linkColor).not.toBe(titleColor);
  });

  test('Code inside SectionTitle scales relative to parent at ~0.875× ratio', async ({ page }) => {
    // Inline Code is 0.875em, so in a heading it scales with the heading.
    const titleFs = await getFontSize(page.locator('[data-testid="inherit-size-section-title"]'));
    const codeFs = await getFontSize(page.locator('[data-testid="inherit-size-code"]'));
    expect(codeFs).toBeLessThan(titleFs);
    expect(codeFs).toBeCloseTo(titleFs * 0.875, 0);
  });
});

// The titles have sizes per screen width of their own, and one more scale inside a Card.
test.describe('inheritSize on the titles', () => {
  const SCREENS = [['a desktop', 1280], ['a tablet', 900], ['a phone', 375]] as const;

  for (const [screen, width] of SCREENS) {
    test(`a title has the size and the line of the text around it, on ${screen}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const text: Record<string, string> = {};
      for (const place of ['page', 'card', 'card-col']) {
        for (const kind of ['text', 'title', 'section-title', 'page-title', 'sized-title']) {
          const el = page.getByTestId(`ist-${place}-${kind}`);
          text[`${place} ${kind}`] = `${await getStyle(el, 'font-size')} on ${await getStyle(el, 'line-height')}`;
        }
      }
      // the parent sets 33px text on 41px lines
      expect(text).toEqual(Object.fromEntries(Object.keys(text).map(key => [key, '33px on 41px'])));
    });
  }
});
