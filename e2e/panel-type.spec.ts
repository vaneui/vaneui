import { test, expect, getFontSize } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PanelTypeFixtures'] });

// Title and Text inside a Card or Modal, and the Breadcrumb text at every size
// (fixtures: PanelTypeFixtures in e2e/fixtures/test-fixtures.tsx).

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="panel-type-section"]');
});

const fs = (page: import('@playwright/test').Page, id: string) => getFontSize(page.getByTestId(id));

test.describe('Card and Modal type scale', () => {
  test('a Title in a Card is 18px and an unsized Text 14px; the page keeps 18 and 16', async ({ page }) => {
    // Text kept the page copy size (16px) in a Card; a page Title md is 18px too since 1.10
    expect(await fs(page, 'pt-card-title')).toBe(18);
    expect(await fs(page, 'pt-card-text')).toBe(14);
    expect(await fs(page, 'pt-page-title')).toBe(18);
    expect(await fs(page, 'pt-page-text')).toBe(16);
  });

  test('a Text with a size prop keeps its size in a Card', async ({ page }) => {
    expect(await fs(page, 'pt-card-text-sm')).toBe(14);
    expect(await fs(page, 'pt-card-text-lg')).toBe(18);
  });

  test('an unsized List and Blockquote in a Card match its 14px text; a sized List keeps its size', async ({ page }) => {
    // they kept the page copy size (16px), so a feature list sat a step above the card text
    expect(await fs(page, 'pt-card-list')).toBe(14);
    expect(await fs(page, 'pt-card-list-item')).toBe(14);
    expect(await fs(page, 'pt-card-quote')).toBe(14);
    expect(await fs(page, 'pt-card-list-lg')).toBe(18);
    expect(await fs(page, 'pt-page-list')).toBe(16);
  });

  test('a Title in a Card runs 14/16/18/20/24px from xs to xl', async ({ page }) => {
    const want = { xs: 14, sm: 16, md: 18, lg: 20, xl: 24 };
    for (const [size, px] of Object.entries(want)) {
      expect(await fs(page, `pt-card-title-${size}`)).toBe(px);
    }
  });

  test('the parts and a Row in the Card count, a Section in it does not, and bare text is 14px', async ({ page }) => {
    expect(await fs(page, 'pt-parts-title')).toBe(18);
    expect(await fs(page, 'pt-parts-text')).toBe(14);
    expect(await fs(page, 'pt-card-row-title')).toBe(18);
    // the surface sets 14px on itself since 1.10, so bare text matches the Text in it
    expect(await fs(page, 'pt-card-bare')).toBe(14);
    // a page Title md is 18px on a wide screen too, so the phone width tells them apart
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await fs(page, 'pt-card-row-title')).toBe(18);
    // a Section sets page type again, which a phone steps down
    expect(await fs(page, 'pt-card-section-title')).toBeLessThan(18);
  });

  test('nested layout wrappers count too: a Row and a Col, a Grid, at any depth', async ({ page }) => {
    // one wrapper deep was the limit: a Title in Card > Row > Col was 24px and its Text 16px
    expect(await fs(page, 'pt-row-col-title')).toBe(18);
    expect(await fs(page, 'pt-row-col-text')).toBe(14);
    expect(await fs(page, 'pt-grid-title')).toBe(18);
    expect(await fs(page, 'pt-grid-text')).toBe(14);
    expect(await fs(page, 'pt-body-row-col-title')).toBe(18);
    expect(await fs(page, 'pt-deep4-title')).toBe(18);
    // the scope has no depth limit (the selector chains it replaced stopped at four wrappers)
    expect(await fs(page, 'pt-deep5-title')).toBe(18);
    // behind a component that is not a wrapper, the page size stays (16px on a phone)
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await fs(page, 'pt-deep5-title')).toBe(18);
    expect(await fs(page, 'pt-alert-col-title')).toBe(16);
  });

  test('the Card title keeps 18px on a phone, where a page Title is 16px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await fs(page, 'pt-card-title')).toBe(18);
    expect(await fs(page, 'pt-page-title')).toBe(16);
  });

  test('a Title in a ModalHeader is 18px and a Text in a ModalBody 14px', async ({ page }) => {
    await page.getByTestId('pt-modal-open').click();
    await expect(page.getByTestId('pt-modal')).toBeVisible();
    expect(await fs(page, 'pt-modal-title')).toBe(18);
    expect(await fs(page, 'pt-modal-text')).toBe(14);
  });
});

test.describe('Breadcrumb text size', () => {
  test('follows the size prop: 12/14/16/18/20px from xs to xl', async ({ page }) => {
    // the text was 16px at every size
    const want = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 };
    for (const [size, px] of Object.entries(want)) {
      expect(await fs(page, `pt-breadcrumb-${size}-link`)).toBe(px);
      expect(await fs(page, `pt-breadcrumb-${size}-current`)).toBe(px);
    }
  });

  test('is 14px by default, the text size of a default Button', async ({ page }) => {
    expect(await fs(page, 'pt-breadcrumb-default-current')).toBe(14);
    expect(await fs(page, 'pt-breadcrumb-default-current')).toBe(await getFontSize(page.getByTestId('pt-button-default')));
  });
});
