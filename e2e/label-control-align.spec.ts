import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['label-align-section', 'label-size-section'] });

// A checkbox in a Label stays on the first text row (`selfStart`), an Input's label in the middle.

/** Vertical center of an element's border box. */
async function centerY(page: import('@playwright/test').Page, testId: string): Promise<number> {
  return page.locator(`[data-testid="${testId}"]`).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });
}

/** Vertical center of the FIRST rendered line of an (inline) element's text. */
async function firstLineCenterY(page: import('@playwright/test').Page, testId: string): Promise<number> {
  return page.locator(`[data-testid="${testId}"]`).evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = range.getClientRects();
    const first = rects[0];
    return first.top + first.height / 2;
  });
}

// In px, for font sizes that differ between the row's text and the checkbox (md Text by an sm label).
const ROW_TOLERANCE = 5;
// Centered with a single-line label beside an input — should be near-exact.
const CENTER_TOLERANCE = 3;

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="label-align-section"]');
});

test.describe('Checkbox aligns to the first text row', () => {
  test('sample 1: checkbox centered on first line of wrapping text', async ({ page }) => {
    const checkbox = await centerY(page, 's1-checkbox');
    const firstLine = await firstLineCenterY(page, 's1-text');
    expect(Math.abs(checkbox - firstLine)).toBeLessThanOrEqual(ROW_TOLERANCE);
  });

  test('sample 2: checkbox centered on the first of two stacked rows', async ({ page }) => {
    const checkbox = await centerY(page, 's2-checkbox');
    const firstRow = await centerY(page, 's2-text-first');
    expect(Math.abs(checkbox - firstRow)).toBeLessThanOrEqual(ROW_TOLERANCE);
  });

  test('sample 2: checkbox is NOT centered across both rows (regression guard)', async ({ page }) => {
    // Centered across both rows, it would sit at least half a line lower.
    const checkbox = await centerY(page, 's2-checkbox');
    const firstRow = await centerY(page, 's2-text-first');
    expect(checkbox).toBeLessThan(firstRow + ROW_TOLERANCE);
  });
});

test.describe('Input label stacks above the input (U1)', () => {
  test('sample 3: the input sits below its label text (Label defaults to column)', async ({ page }) => {
    const input = await centerY(page, 's3-input');
    const labelText = await centerY(page, 's3-label-text');
    // default <Label> now stacks label-above-input, so the input is lower
    expect(input).toBeGreaterThan(labelText);
  });
});
