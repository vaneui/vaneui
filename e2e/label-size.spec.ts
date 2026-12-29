import { test, expect, getFontSize, getStyle } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['label-size-section', 'dark-mode-section'] });

// Unit tests check the `data-size` a Label passes on; this checks the size the control then computes to.

async function boxWidth(page: import('./base').Page, testId: string): Promise<number> {
  return parseFloat(await getStyle(page.locator(`[data-testid="${testId}"]`), 'width'));
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="label-size-section"]');
});

test.describe('Label propagates its size to nested controls (computed styles)', () => {
  test('Input height scales with the wrapping Label size', async ({ page }) => {
    // controls keep 14px text from sm to lg and grow in height
    const lg = (await page.locator('[data-testid="lbl-lg-input"]').boundingBox())!.height;
    const sm = (await page.locator('[data-testid="lbl-sm-input"]').boundingBox())!.height;
    expect(lg).toBeGreaterThan(sm);
  });

  test('propagated Input size matches a standalone Input of the same size', async ({ page }) => {
    const lblLg = await getFontSize(page.locator('[data-testid="lbl-lg-input"]'));
    const stdLg = await getFontSize(page.locator('[data-testid="std-lg-input"]'));
    expect(lblLg).toBeCloseTo(stdLg, 1);

    const lblSm = await getFontSize(page.locator('[data-testid="lbl-sm-input"]'));
    const stdSm = await getFontSize(page.locator('[data-testid="std-sm-input"]'));
    expect(lblSm).toBeCloseTo(stdSm, 1);
  });

  test('Checkbox box size scales with the wrapping Label size', async ({ page }) => {
    expect(await boxWidth(page, 'lbl-lg-checkbox')).toBeGreaterThan(
      await boxWidth(page, 'lbl-sm-checkbox'),
    );
  });

  test('propagated Checkbox size matches a standalone Checkbox of the same size', async ({ page }) => {
    expect(await boxWidth(page, 'lbl-lg-checkbox')).toBeCloseTo(await boxWidth(page, 'std-lg-checkbox'), 0);
    expect(await boxWidth(page, 'lbl-sm-checkbox')).toBeCloseTo(await boxWidth(page, 'std-sm-checkbox'), 0);
  });
});
