import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['inline-align-section', 'card-gap-padding'] });

// The text of an inline Code, Kbd or Mark sits on the baseline of the text around it (no `align-middle`).

/** Top edge (== baseline Y) of a zero-size baseline strut. */
async function strutTop(page: import('@playwright/test').Page, testId: string): Promise<number> {
  return page.locator(`[data-testid="${testId}"]`).evaluate((el) => el.getBoundingClientRect().top);
}

// Above sub-pixel noise and below the smallest regression seen (1px).
const BASELINE_TOLERANCE = 0.5;

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="inline-align-section"]');
});

for (const c of ['code', 'kbd', 'mark'] as const) {
  test(`${c} baseline aligns with surrounding text`, async ({ page }) => {
    const parentBaseline = await strutTop(page, `align-${c}-parentbl`);
    const innerBaseline = await strutTop(page, `align-${c}-innerbl`);
    expect(Math.abs(innerBaseline - parentBaseline)).toBeLessThanOrEqual(BASELINE_TOLERANCE);
  });
}
