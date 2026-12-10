import { test, expect, getStyle, getColor, getFontSize } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['table-section', 'form-controls-section'] });

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="table-section"]');
});

test.describe('Table', () => {
  test('Table renders as <table> with border-collapse', async ({ page }) => {
    const el = page.locator('[data-testid="table-el"]');
    expect(await el.evaluate(e => e.tagName.toLowerCase())).toBe('table');
    expect(await getStyle(el, 'border-collapse')).toBe('collapse');
  });

  test('Th renders as <th>, Td renders as <td>', async ({ page }) => {
    const th = page.locator('[data-testid="table-th"]');
    const td = page.locator('[data-testid="table-td"]');
    expect(await th.evaluate(e => e.tagName.toLowerCase())).toBe('th');
    expect(await td.evaluate(e => e.tagName.toLowerCase())).toBe('td');
  });

  test('cells have a 1px bottom row-rule border', async ({ page }) => {
    const th = page.locator('[data-testid="table-th"]');
    const td = page.locator('[data-testid="table-td"]');

    expect(parseFloat(await getStyle(th, 'border-bottom-width'))).toBe(1);
    expect(await getStyle(th, 'border-bottom-style')).toBe('solid');
    expect(parseFloat(await getStyle(td, 'border-bottom-width'))).toBe(1);
    expect(await getStyle(td, 'border-bottom-style')).toBe('solid');
  });

  test('header cell is medium (font-weight 500)', async ({ page }) => {
    const th = page.locator('[data-testid="table-th"]');
    const weight = parseInt(await getStyle(th, 'font-weight'), 10);
    expect(weight).toBe(500);
  });

  test('body cell keeps normal weight (lighter than the header)', async ({ page }) => {
    const th = parseInt(await getStyle(page.locator('[data-testid="table-th"]'), 'font-weight'), 10);
    const td = parseInt(await getStyle(page.locator('[data-testid="table-td"]'), 'font-weight'), 10);
    expect(td).toBeLessThan(th);
  });

  test('cell padding grows strictly from xs to xl', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const paddings: number[] = [];
    for (const size of sizes) {
      paddings.push(parseFloat(await getStyle(page.locator(`[data-testid="table-cell-${size}"]`), 'padding-top')));
    }
    for (let i = 1; i < paddings.length; i++) {
      expect(paddings[i]).toBeGreaterThan(paddings[i - 1]);
    }
  });

  test('cell font-size grows strictly from xs to xl', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const fontSizes: number[] = [];
    for (const size of sizes) {
      fontSizes.push(await getFontSize(page.locator(`[data-testid="table-cell-${size}"]`)));
    }
    for (let i = 1; i < fontSizes.length; i++) {
      expect(fontSizes[i]).toBeGreaterThan(fontSizes[i - 1]);
    }
  });

  test('muted header color differs from the default body cell color', async ({ page }) => {
    const headerColor = await getColor(page.locator('[data-testid="table-th"]'));
    const bodyColor = await getColor(page.locator('[data-testid="table-td"]'));
    expect(headerColor).not.toBe(bodyColor);
  });

  test('container size cascades to default cells (Table lg cell > Table sm cell)', async ({ page }) => {
    const sm = page.locator('[data-testid="tbl-cascade-sm"]');
    const lg = page.locator('[data-testid="tbl-cascade-lg"]');
    expect(parseFloat(await getStyle(lg, 'padding-top'))).toBeGreaterThan(parseFloat(await getStyle(sm, 'padding-top')));
    expect(await getFontSize(lg)).toBeGreaterThan(await getFontSize(sm));
  });

  test('an explicit cell size overrides the container cascade', async ({ page }) => {
    // <Td xl> inside <Table xs>: a cascade would make it the smallest cell; the
    // explicit xl must instead make it larger than the lg-table default cell.
    const overrideXl = page.locator('[data-testid="tbl-override"]');
    const lg = page.locator('[data-testid="tbl-cascade-lg"]');
    expect(await getFontSize(overrideXl)).toBeGreaterThan(await getFontSize(lg));
    expect(parseFloat(await getStyle(overrideXl, 'padding-top'))).toBeGreaterThan(parseFloat(await getStyle(lg, 'padding-top')));
  });

  test('a row size overrides the table cascade for that row', async ({ page }) => {
    // <Tr sm> inside <Table lg>: its cell must be smaller than the table-lg cell.
    const rowSm = page.locator('[data-testid="tbl-row-override"]');
    const lg = page.locator('[data-testid="tbl-cascade-lg"]');
    expect(parseFloat(await getStyle(rowSm, 'padding-top'))).toBeLessThan(parseFloat(await getStyle(lg, 'padding-top')));
    expect(await getFontSize(rowSm)).toBeLessThan(await getFontSize(lg));
  });

  test('an explicit md cell forces md even inside a sized table', async ({ page }) => {
    // <Td md> inside <Table lg> must stay md — smaller than the un-sized lg cell.
    const mdCell = page.locator('[data-testid="tbl-md-in-lg"]');
    const lg = page.locator('[data-testid="tbl-cascade-lg"]');
    expect(await getFontSize(mdCell)).toBeLessThan(await getFontSize(lg));
    expect(parseFloat(await getStyle(mdCell, 'padding-top'))).toBeLessThan(parseFloat(await getStyle(lg, 'padding-top')));
  });
});
