import { test, expect, getStyle, type Locator, type Page } from './base';
import {
  APP_BUILD_HEIGHTS, APP_HEIGHTS, APP_LOOKS, APP_MAX_HEIGHTS, APP_MIN_HEIGHTS, BARE_DIVIDERS, DIVIDER_ROWS, PHONE_HEIGHT, TALL_DIVIDER_ROWS,
} from './fixtures/vertical-divider-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NumbersAndDividersFixtures', 'VerticalDividerFixtures'] });

// Table cell vertical alignment, tabular digits, minW0, divided Row/Col/Stack and the vertical Divider.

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

test.describe('vertical Divider', () => {
  /** The painted line and the content box of the parent around it. */
  const lineIn = (page: Page, id: string) => byId(page, id).evaluate(el => {
    const parent = el.parentElement!;
    const outer = parent.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const px = (of: Element, name: string) => parseFloat(getComputedStyle(of).getPropertyValue(name));
    return {
      top: box.top - outer.top - px(parent, 'padding-top') - px(parent, 'border-top-width'),
      bottom: outer.bottom - px(parent, 'padding-bottom') - px(parent, 'border-bottom-width') - box.bottom,
      // the padding of a padded Divider is left out of the line
      height: box.height - px(el, 'padding-top') - px(el, 'padding-bottom'), width: box.width - px(el, 'padding-left') - px(el, 'padding-right'), room: outer.height,
      painted: getComputedStyle(el).backgroundColor,
    };
  });

  for (const row of TALL_DIVIDER_ROWS) {
    test(`is as tall as its row (${row})`, async ({ page }) => {
      const line = await lineIn(page, `vd-${row}`);
      expect(line.room).toBeGreaterThanOrEqual(20);
      expect(line.height).toBeGreaterThanOrEqual(16);
      expect(Math.abs(line.top)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(line.bottom)).toBeLessThanOrEqual(0.5);
      expect(line.width).toBeCloseTo(1, 1);
      expect(line.painted).not.toBe('rgba(0, 0, 0, 0)');
    });
  }

  test('an alignSelf prop places it', async ({ page }) => {
    const [start, center, end] = await Promise.all(['start', 'center', 'end'].map(side => lineIn(page, `vd-self-${side}`)));
    expect([start, center, end].map(line => line.height)).toEqual([20, 20, 20]);
    expect(start.top).toBeCloseTo(0, 0);
    expect(center.top).toBeCloseTo(center.bottom, 0);
    expect(end.bottom).toBeCloseTo(0, 0);
  });

  test('one with a height of its own stays in the middle of the row', async ({ page }) => {
    for (const id of ['vd-own-style', 'vd-own-class']) {
      const line = await lineIn(page, id);
      expect(line.height, id).toBe(16);
      expect(line.top, id).toBeCloseTo(line.bottom, 0);
    }
  });

  // CSS cannot see this height, and only Chromium needs no align-self to fill the row
  test('one with a height from a rule that names no class of it stays in the middle, in Chromium', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Firefox and Safari put it at the top');
    await page.addStyleTag({ content: '[data-testid="vd-tall-child"] { height: 16px }' });
    const line = await lineIn(page, 'vd-tall-child');
    expect(line.height).toBe(16);
    expect(line.top).toBeCloseTo(line.bottom, 0);
  });

  test.describe('with a class of the app', () => {
    const WITH_HEIGHT = ['app-class', 'app-class-auto', 'app-class-end', 'app-extra', 'app-provider'].map(id => `vd-${id}`);
    const heights = async (page: Page) => Object.fromEntries(await Promise.all(WITH_HEIGHT.map(async id => [id, (await lineIn(page, id)).height])));
    const allOf = (height: number) => Object.fromEntries(WITH_HEIGHT.map(id => [id, height]));

    test('takes the height the class sets', async ({ page }) => {
      await page.addStyleTag({ content: '.sep { height: 16px }' });
      expect(await heights(page)).toEqual(allOf(16));
    });

    test('takes it from a layer of the app too', async ({ page }) => {
      await page.addStyleTag({ content: '@layer app { .sep { height: 16px } }' });
      expect(await heights(page)).toEqual(allOf(16));
    });

    test('takes a share of the row', async ({ page }) => {
      await page.addStyleTag({ content: '.sep { height: 50% }' });
      expect((await lineIn(page, 'vd-app-class')).height).toBe(40);
      expect((await lineIn(page, 'vd-app-extra')).height).toBe(40);
    });

    // the row places it, as it does one with a height in its style
    test('stays where the row puts it, in the middle or at the end', async ({ page }) => {
      await page.addStyleTag({ content: '.sep { height: 16px }' });
      for (const id of WITH_HEIGHT.filter(id => id !== 'vd-app-class-end')) {
        const line = await lineIn(page, id);
        expect(line.height, id).toBe(16);
        expect(line.top, id).toBeCloseTo(line.bottom, 0);
      }
      const atEnd = await lineIn(page, 'vd-app-class-end');
      expect(atEnd.height).toBe(16);
      expect(atEnd.bottom).toBeCloseTo(0, 0);
    });
  });

  test('in a centered column it takes the free height and stays in the middle', async ({ page }) => {
    const { line, column } = await byId(page, 'vd-timeline').evaluate(el => ({
      line: el.getBoundingClientRect().toJSON() as DOMRect, column: el.parentElement!.getBoundingClientRect().toJSON() as DOMRect,
    }));
    expect(line.height).toBeGreaterThan(20);
    expect(line.left + line.width / 2).toBeCloseTo(column.left + column.width / 2, 0);
  });

  test('a horizontal Divider in a Row stays a line across, in the middle', async ({ page }) => {
    const box = await byId(page, 'vd-horizontal').evaluate(el => {
      const row = el.parentElement!.getBoundingClientRect();
      const line = el.getBoundingClientRect();
      return { width: line.width, height: line.height, above: line.top - row.top, below: row.bottom - line.bottom };
    });
    expect(box.width).toBeGreaterThan(100);
    expect(box.height).toBeCloseTo(1, 1);
    expect(Math.abs(box.above - box.below)).toBeLessThanOrEqual(1);
  });
});

test.describe('a vertical Divider that an app styles', () => {
  test.use({ sections: ['NumbersAndDividersFixtures', 'StyledDividerFixtures'] });

  const DESKTOP = 1280;
  const PHONE = 375;
  const ROWS = Object.keys(DIVIDER_ROWS);
  const hasHeight = (row: string) => DIVIDER_ROWS[row].row?.style?.height !== undefined;
  const ROWS_WITH_HEIGHT = ROWS.filter(hasHeight);

  /** The lines of the styles, each in every row, measured across the row, or across the column of a row that stacks. */
  const boxesOf = (page: Page, styles: string[], rows = ROWS) => page.evaluate(({ styles, rows }) => styles.flatMap(style => rows.map(row => {
    const line = document.querySelector(`[data-testid="vd-${style} / ${row}"]`)!;
    const parent = line.parentElement!;
    const probe = document.createElement('span');
    probe.style.cssText = 'display: inline-block; width: 0; height: 0';
    line.previousElementSibling!.append(probe);
    const baseline = probe.getBoundingClientRect().bottom;
    probe.remove();
    const [box, outer] = [line.getBoundingClientRect(), parent.getBoundingClientRect()];
    const stacked = getComputedStyle(parent).flexDirection.startsWith('column');
    return {
      style,
      row,
      height: box.height,
      before: stacked ? box.left - outer.left : box.top - outer.top,
      after: stacked ? outer.right - box.right : outer.bottom - box.bottom,
      toBaseline: stacked ? Infinity : baseline - box.bottom,
    };
  })), { styles, rows });

  type Box = Awaited<ReturnType<typeof boxesOf>>[number];

  const inWords = ({ height, before, after, toBaseline }: Pick<Box, 'height' | 'before' | 'after' | 'toBaseline'>) => {
    const near = (a: number, b: number) => Math.abs(a - b) <= 1;
    if (near(height, 0)) return 'not drawn';
    if (near(before, 0) && near(after, 0)) return 'as tall as the row';
    const place = near(before, after) ? 'middle' : near(before, 0) ? 'start' : near(after, 0) ? 'end' : near(toBaseline, 0) ? 'baseline' : undefined;
    return `${Math.round(height)}px ${place ? `at the ${place}` : `with ${before.toFixed(1)}px before and ${after.toFixed(1)}px after it`}`;
  };

  /** `<style> / <row>` with what is drawn there. */
  const linesOf = async (page: Page, styles: string[], { rows = ROWS, width = DESKTOP } = {}) => {
    await page.setViewportSize({ width, height: 900 });
    return Object.fromEntries((await boxesOf(page, styles, rows)).map(box => [`${box.style} / ${box.row}`, inWords(box)]));
  };

  const expected = (styles: string[], rows: string[], words: (row: string) => string) => (
    Object.fromEntries(styles.flatMap(style => rows.map(row => [`${style} / ${row}`, words(row)])))
  );
  const asTallAsTheRow = (styles: string[], rows = ROWS) => expected(styles, rows, () => 'as tall as the row');
  /** What 1.20.2 drew for a line of 16px, on a desktop and on a phone alike. */
  const placed = (styles: string[], rows = ROWS) => expected(styles, rows, row => `16px at the ${DIVIDER_ROWS[row].place}`);

  const expectPlaced = async (page: Page, styles: string[]) => {
    expect.soft(await linesOf(page, styles), 'on a desktop').toEqual(placed(styles));
    expect.soft(await linesOf(page, styles, { width: PHONE }), 'on a phone').toEqual(placed(styles));
  };

  test('keeps the height the app gives it, and its place in every Row', async ({ page }) => {
    await page.addStyleTag({ content: '.sep { height: 16px }' });
    await expectPlaced(page, Object.keys(APP_HEIGHTS));
  });

  test('keeps both when the class is in a layer of the app', async ({ page }) => {
    await page.addStyleTag({ content: '@layer app { .sep { height: 16px } }' });
    await expectPlaced(page, ['class', 'provider class', 'provider class for a default prop']);
  });

  test.describe('in the Tailwind build of the app', () => {
    test.use({ harnessPage: '/test-tailwind.html' });
    test.skip(() => test.info().project.name === 'prebuilt', 'the tailwind project opens the same page in Chromium');

    test('keeps the height of an @utility or a theme key, and its place in every Row', async ({ page }) => {
      await expectPlaced(page, Object.keys(APP_BUILD_HEIGHTS));
    });

    test('takes a height on phones alone', async ({ page }) => {
      const at = (width: number) => linesOf(page, [PHONE_HEIGHT], { rows: ROWS_WITH_HEIGHT, width });
      expect(await at(DESKTOP)).toEqual(asTallAsTheRow([PHONE_HEIGHT], ROWS_WITH_HEIGHT));
      expect(await at(PHONE)).toEqual(placed([PHONE_HEIGHT], ROWS_WITH_HEIGHT));
    });
  });

  test('stops at the most the app gives it, in the same place', async ({ page }) => {
    const styles = Object.keys(APP_MAX_HEIGHTS);
    expect(await linesOf(page, styles, { rows: ROWS_WITH_HEIGHT })).toEqual(placed(styles, ROWS_WITH_HEIGHT));
  });

  test('takes at least what the app gives it, and stays inside the Row', async ({ page }) => {
    for (const { style, row, height, before, after } of await boxesOf(page, Object.keys(APP_MIN_HEIGHTS))) {
      expect.soft(height, `${style} / ${row}`).toBeGreaterThanOrEqual(24);
      expect.soft(Math.min(before, after), `room around ${style} / ${row}`).toBeGreaterThanOrEqual(-0.5);
    }
  });

  test('is as tall as the Row when nothing gives it a height', async ({ page }) => {
    await page.addStyleTag({ content: '.sep { height: 16px }' });
    const styles = Object.keys(BARE_DIVIDERS);
    expect(await linesOf(page, styles)).toEqual(asTallAsTheRow(styles));
  });

  // CSS cannot tell such a class from one with a height, and only Chromium has a keyword that is right for both.
  test('is as tall as the Row under a class without a height, in Firefox and Safari where the Row has one', async ({ page, browserName }) => {
    await page.addStyleTag({ content: '.tint { background-color: rgb(255, 0, 0) }' });
    expect(await getStyle(byId(page, 'vd-color class / with a height'), 'background-color')).toBe('rgb(255, 0, 0)');
    const styles = Object.keys(APP_LOOKS);
    const lines = await linesOf(page, styles);
    const always = ROWS.filter(row => hasHeight(row) || (browserName === 'chromium' && row !== 'itemsBaseline'));
    const others = ROWS.filter(row => !always.includes(row));
    expect(lines).toMatchObject(asTallAsTheRow(styles, always));
    // the others may be left undrawn, as in 1.20.2, never a line that sticks out of its Row
    for (const name of Object.keys(asTallAsTheRow(styles, others))) {
      expect.soft(['not drawn', 'as tall as the row'], name).toContain(lines[name]);
    }
  });
});
