import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NumbersAndDividersFixtures'] });

// Table cell vertical alignment, tabular digits, minW0 and divided Row/Col/Stack.

/** Resolve a CSS expression to a computed color inside `el`, so var() refs resolve in its scope */
async function colorIn(el: Locator, css: string): Promise<string> {
  return el.evaluate((node, value) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    node.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, css);
}

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="numbers-dividers-section"]');
});

test.describe('Table vertical alignment', () => {
  test('cells sit at the top by default', async ({ page }) => {
    expect(await getStyle(byId(page, 'va-default-cell'), 'vertical-align')).toBe('top');
  });

  test('alignMiddle on the Table reaches every cell, and the short cell is centered in its row', async ({ page }) => {
    const cell = byId(page, 'va-middle-cell');
    expect(await getStyle(cell, 'vertical-align')).toBe('middle');
    const box = await cell.evaluate(td => {
      const range = document.createRange();
      range.selectNodeContents(td);
      const text = range.getBoundingClientRect();
      const row = (td.parentElement as HTMLElement).getBoundingClientRect();
      return { above: text.top - row.top, below: row.bottom - text.bottom };
    });
    // the row is three lines tall: a top-aligned cell would leave no room above the text
    expect(box.above).toBeGreaterThan(10);
    expect(Math.abs(box.above - box.below)).toBeLessThanOrEqual(3);
  });

  test('the nearest section, row or cell wins', async ({ page }) => {
    expect(await getStyle(byId(page, 'va-section-cell'), 'vertical-align')).toBe('bottom');
    expect(await getStyle(byId(page, 'va-row-cell'), 'vertical-align')).toBe('top');
    expect(await getStyle(byId(page, 'va-own-cell'), 'vertical-align')).toBe('baseline');
  });

  test('a nested table starts at the top again', async ({ page }) => {
    expect(await getStyle(byId(page, 'va-nested-cell'), 'vertical-align')).toBe('top');
  });

  test('an align class on a cell still wins over the default', async ({ page }) => {
    expect(await getStyle(byId(page, 'va-class-cell'), 'vertical-align')).toBe('middle');
  });
});

test.describe('tabularNums', () => {
  test('sets tabular digits on the component and the text inside it', async ({ page }) => {
    expect(await getStyle(byId(page, 'tn-text'), 'font-variant-numeric')).toBe('tabular-nums');
    expect(await getStyle(byId(page, 'tn-card'), 'font-variant-numeric')).toBe('tabular-nums');
    expect(await getStyle(byId(page, 'tn-card-text'), 'font-variant-numeric')).toBe('tabular-nums');
    expect(await getStyle(byId(page, 'tn-table-cell'), 'font-variant-numeric')).toBe('tabular-nums');
  });

  test('leaves other text alone, and proportionalNums undoes an inherited one', async ({ page }) => {
    expect(await getStyle(byId(page, 'tn-plain'), 'font-variant-numeric')).toBe('normal');
    expect(await getStyle(byId(page, 'tn-proportional'), 'font-variant-numeric')).toBe('proportional-nums');
  });
});

test.describe('minW0', () => {
  test('without it a Col grows past its Row to fit a long line; with it the Col fits and the text truncates', async ({ page }) => {
    const plain = await byId(page, 'mw-plain').evaluate(el => el.getBoundingClientRect().width);
    const zero = await byId(page, 'mw-zero').evaluate(el => el.getBoundingClientRect().width);
    expect(plain).toBeGreaterThan(160);
    expect(zero).toBeLessThanOrEqual(160);
    expect(await getStyle(byId(page, 'mw-zero'), 'min-width')).toBe('0px');
    const text = byId(page, 'mw-zero-text');
    expect(await text.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  });
});

test.describe('divided Row, Col and Stack', () => {
  test('a Col draws a 1px divider-colored line above every child after the first, and drops the gap', async ({ page }) => {
    const col = byId(page, 'dv-col');
    const first = byId(page, 'dv-col-first');
    const second = byId(page, 'dv-col-second');
    expect(await getStyle(first, 'border-top-width')).toBe('0px');
    expect(await getStyle(second, 'border-top-width')).toBe('1px');
    expect(await getStyle(second, 'border-top-style')).toBe('solid');
    expect(await getStyle(second, 'border-top-color')).toBe(await colorIn(col, 'var(--divider-color)'));
    expect(await getStyle(second, 'border-left-width')).toBe('0px');
    const firstBox = await first.boundingBox();
    const secondBox = await second.boundingBox();
    expect(Math.round(secondBox!.y - (firstBox!.y + firstBox!.height))).toBe(0);
  });

  test('a Stack draws the same lines', async ({ page }) => {
    expect(await getStyle(byId(page, 'dv-stack-second'), 'border-top-width')).toBe('1px');
  });

  test('a Row draws a line on the inline start of every child after the first', async ({ page }) => {
    const row = byId(page, 'dv-row');
    const second = byId(page, 'dv-row-second');
    expect(await getStyle(byId(page, 'dv-row-first'), 'border-left-width')).toBe('0px');
    expect(await getStyle(second, 'border-left-width')).toBe('1px');
    expect(await getStyle(second, 'border-top-width')).toBe('0px');
    expect(await getStyle(second, 'border-left-color')).toBe(await colorIn(row, 'var(--divider-color)'));
  });

  test('a Row that stacks on mobile turns its lines horizontal below 768px', async ({ page }) => {
    const second = byId(page, 'dv-row-stack-second');
    await page.setViewportSize({ width: 1280, height: 900 });
    expect(await getStyle(second, 'border-left-width')).toBe('1px');
    expect(await getStyle(second, 'border-top-width')).toBe('0px');
    await page.setViewportSize({ width: 500, height: 900 });
    expect(await getStyle(second, 'border-left-width')).toBe('0px');
    expect(await getStyle(second, 'border-top-width')).toBe('1px');
  });

  test('a Card child keeps its own border on the other sides', async ({ page }) => {
    const second = byId(page, 'dv-card-second');
    expect(await getStyle(second, 'border-top-width')).toBe('1px');
    expect(await getStyle(second, 'border-left-width')).toBe('1px');
    expect(await getStyle(byId(page, 'dv-card-first'), 'border-top-width')).toBe('1px');
  });

  test('on a filled surface the line takes the divider color of the fill', async ({ page }) => {
    const col = byId(page, 'dv-col-on-fill');
    const second = byId(page, 'dv-col-on-fill-second');
    const line = await getStyle(second, 'border-top-color');
    expect(line).toBe(await colorIn(col, 'var(--divider-color)'));
    expect(line).not.toBe('rgba(0, 0, 0, 0)');
  });
});
