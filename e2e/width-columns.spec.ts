import { test, expect, type Page } from './base';
import { BOXED, CAPPED, GRID_SHAPES, MAX_WIDTHS, SIZES, type Columns } from './fixtures/width-columns-fixtures';

// Maximum widths and the columns of a grid, as drawn: each test opens the page once and measures it in one go.

const px = (width: number) => Math.round(width * 10) / 10;

async function open(page: Page, testPage: string, width: number, section: string) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(testPage);
  await page.waitForSelector(`[data-testid="${section}"]`);
}

/** How far the page scrolls sideways. */
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

type Capped = {
  /** The width of the space, and of the component in it as a reader sees it. */
  space: number; width: number;
  /** The width of the field, and how far the "$", the chevron and the icons stick out of it. */
  field: number; partsOut: number;
  /** 65 of its own "0" characters, in px. */
  prose: number;
  /** How far the component runs out of its space. */
  over: number;
};

/** Every `mw-` space of the page, by the rest of its test id. */
const measureCapped = (page: Page) => page.evaluate(() => {
  const out: Record<string, Capped> = {};
  for (const space of document.querySelectorAll<HTMLElement>('[data-testid^="mw-"]')) {
    const outer = space.firstElementChild as HTMLElement;
    const field = outer.matches('input, select, textarea') ? outer : outer.querySelector('input, select, textarea');
    // the wrapper of a plain Input has no box
    const shown = getComputedStyle(outer).display === 'contents' ? field! : outer;
    const box = shown.getBoundingClientRect();
    const fieldBox = (field ?? shown).getBoundingClientRect();
    const parts = field && field !== shown && field.parentElement === shown
      ? [...shown.children].filter(part => part !== field && part.getClientRects().length > 0).map(part => part.getBoundingClientRect())
      : [];
    let prose = 0;
    if (space.dataset.testid!.startsWith('mw-prose')) {
      const ruler = document.createElement('span');
      ruler.style.cssText = 'display:inline-block;width:65ch;height:0';
      shown.append(ruler);
      prose = ruler.getBoundingClientRect().width;
      ruler.remove();
    }
    const held = space.getBoundingClientRect();
    out[space.dataset.testid!.slice(3)] = {
      space: held.width, width: box.width, field: fieldBox.width, prose, over: Math.max(box.right - held.right, held.left - box.left),
      partsOut: Math.max(0, ...parts.map(part => Math.max(part.right - fieldBox.right, fieldBox.left - part.left))),
    };
  }
  return out;
}) as Promise<Record<string, Capped>>;

/** The width of each named space, for a comparison that names every wrong one. */
const widths = (all: Record<string, Capped>, names: string[]) =>
  Object.fromEntries(names.map(name => [name, px(all[name].width)]));
const every = (names: string[], width: number) => Object.fromEntries(names.map(name => [name, width]));

test.describe('A maximum width', () => {
  test.use({ sections: ['MaxWidthFixtures'] });
  const named = (kind: string, of: object | readonly string[]) => (Array.isArray(of) ? of : Object.keys(of)).map(name => `${kind}-${name}`);

  test('is what the props say on a desktop', async ({ page, testPage, harnessPage }) => {
    await open(page, testPage, 1280, 'max-width-section');
    const all = await measureCapped(page);
    const sizesToText = await page.evaluate(() => CSS.supports('field-sizing', 'content'));

    await test.step('holds every component to 448px in a wide box, and fills a narrow one', () => {
      expect.soft(widths(all, named('wide', CAPPED))).toEqual(every(named('wide', CAPPED), 448));
      expect.soft(widths(all, named('narrow', CAPPED))).toEqual(every(named('narrow', CAPPED), 300));
      expect.soft(widths(all, ['in-col', 'in-row'])).toEqual({ 'in-col': 448, 'in-row': 448 });
    });

    await test.step('is 320, 384, 448, 512 and 576px by its name, whatever the size of the component', () => {
      expect.soft(widths(all, named('key', MAX_WIDTHS)))
        .toEqual(Object.fromEntries(Object.entries(MAX_WIDTHS).map(([key, width]) => [`key-${key}`, width])));
      expect.soft(widths(all, named('size', SIZES))).toEqual(every(named('size', SIZES), 448));
    });

    await test.step('for prose is 65 characters of the text at its own size', () => {
      const sizes = named('prose', SIZES);
      for (const name of sizes) {
        expect.soft(Math.abs(all[name].width - all[name].prose), `${name}: ${all[name].width}px, 65 characters are ${all[name].prose}px`).toBeLessThanOrEqual(1);
      }
      expect.soft(all['prose-lg'].width).toBeGreaterThan(all['prose-sm'].width);
      expect(px(all['prose-narrow'].width)).toBe(300);
    });

    await test.step('holds a field together with its chevron, sections and error icon', () => {
      for (const [kind, width] of [['boxed', 448], ['boxed-provider', 448], ['boxed-narrow', 300]] as const) {
        const names = named(kind, BOXED);
        expect.soft(widths(all, names)).toEqual(every(names, width));
        // the field fills the control, or a part would stand apart from it
        expect.soft(Object.fromEntries(names.map(name => [name, px(all[name].field)]))).toEqual(every(names, width));
        expect.soft(names.filter(name => all[name].partsOut > 1), 'a part outside its field').toEqual([]);
      }
    });

    await test.step('lets an autosize field grow with its text, up to the maximum', () => {
      // without field-sizing the field is at full width
      for (const control of sizesToText ? ['input', 'prefix', 'select'] : []) {
        const [short, middle, long] = ['short', 'middle', 'long'].map(length => all[`autosize-${control}-${length}`]);
        expect.soft(short.width, `a short ${control}`).toBeLessThan(middle.width);
        expect.soft(middle.width, `a middle ${control}`).toBeLessThan(320);
        expect.soft(px(long.width), `a long ${control}`).toBe(320);
        expect.soft(px(long.field), `the field of a long ${control}`).toBe(320);
        expect.soft(long.partsOut, `the parts of a long ${control}`).toBeLessThanOrEqual(1);
      }
      expect.soft(widths(all, ['autosize-narrow'])).toEqual({ 'autosize-narrow': 300 });
    });

    await test.step("wins over a screen's width, and gives way to an app's own class", () => {
      expect.soft(widths(all, ['screen-card', 'screen-input', 'class-card'])).toEqual({ 'screen-card': 448, 'screen-input': 448, 'class-card': 160 });
    });

    await test.step('keeps a truncated Text as wide as its words inside a box narrower than the maximum', () => {
      expect.soft(widths(all, ['truncate-wide', 'truncate-narrow'])).toEqual({ 'truncate-wide': 448, 'truncate-narrow': 300 });
    });

    await test.step('keeps a picture larger than both inside its box, without wFull too', () => {
      expect.soft(widths(all, ['picture-wide', 'picture-narrow'])).toEqual({ 'picture-wide': 448, 'picture-narrow': 300 });
    });

    await test.step("leaves an app's own classes for each screen on a picture alone", () => {
      // the prebuilt harness loads its utilities before the library's sheet, which holds max-w-xs too
      if (harnessPage.includes('tailwind')) expect.soft(widths(all, ['picture-class'])).toEqual({ 'picture-class': 512 });
    });
  });

  for (const viewport of [375, 320]) {
    test(`fills a ${viewport}px phone and runs over nothing`, async ({ page, testPage }) => {
      await open(page, testPage, viewport, 'max-width-section');
      const all = await measureCapped(page);
      const names = named('page', CAPPED);
      // 16px of the page on each side
      expect.soft(widths(all, names)).toEqual(every(names, viewport - 32));
      expect.soft(names.filter(name => all[name].over > 0.5)).toEqual([]);
      expect(await sideways(page)).toBe(0);
    });
  }
});

type Grid = {
  /** The cells that start a column, by their left edge: what a reader counts. */
  columns: number;
  /** The widest and the narrowest column, and how far the last one ends from the grid's edge. */
  spread: number; rest: number;
  lines: { cells: number; outlined: number; gaps: number[]; others: string[] };
};

const measureGrids = (page: Page) => page.evaluate(() => {
  const out: Record<string, Grid> = {};
  const round = (value: number) => Math.round(value * 100) / 100;
  for (const grid of document.querySelectorAll<HTMLElement>('[data-testid^="gc"]')) {
    const cells = [...grid.children].map(cell => cell.getBoundingClientRect());
    const lefts = [...new Set(cells.map(cell => Math.round(cell.left)))].sort((a, b) => a - b);
    const cellWidths = cells.map(cell => cell.width);
    const firstRow = cells.filter(cell => Math.abs(cell.top - cells[0].top) < 1);
    const box = grid.getBoundingClientRect();
    const outlined = [...grid.children].filter(cell => {
      const style = getComputedStyle(cell);
      return style.outlineStyle === 'solid' && style.outlineWidth === '1px' && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.outlineColor);
    });
    const style = getComputedStyle(grid);
    // a line drawn by the grid itself would stay where a row has no cell
    const others = [
      style.backgroundImage === 'none' ? '' : 'a background image', style.columnRuleStyle === 'none' ? '' : 'a column rule',
      ...['::before', '::after'].map(part => (getComputedStyle(grid, part).content === 'none' ? '' : part)),
    ].filter(Boolean);
    out[grid.dataset.testid!] = {
      columns: lefts.length,
      spread: round(Math.max(...cellWidths) - Math.min(...cellWidths)),
      rest: round(box.right - Math.max(...cells.map(cell => cell.right))),
      lines: {
        cells: cells.length, outlined: outlined.length, others,
        gaps: [...new Set(firstRow.slice(1).map((cell, i) => round(cell.left - firstRow[i].right)))],
      },
    };
  }
  return out;
}) as Promise<Record<string, Grid>>;

/** The set counts of the autoFit grids; at the other widths they fit like `gc-fit`. */
const FIT = { 'gc-fit-phone': { 375: 1 }, 'gc-fit-tablet': { 900: 2 }, 'gc-fit-both': { 900: 4, 375: 2 } } as Record<string, Partial<Columns>>;
const OTHERS: Record<string, Columns> = {
  'gc-provider': { 1280: 4, 900: 3, 375: 1 },
  'gc-provider-off': { 1280: 4, 900: 2, 375: 2 },
  'gc-class': { 1280: 4, 900: 2, 375: 4 },
};
const DIVIDED: Record<string, Columns> = {
  'gc-divided': { 1280: 4, 900: 3, 375: 1 },
  'gc-divided-many': { 1280: 6, 900: 4, 375: 3 },
};

test.describe('The columns of a grid', () => {
  test.use({ sections: ['GridColsFixtures'] });

  for (const viewport of [1280, 900, 375] as const) {
    test(`are the set ones at ${viewport}px`, async ({ page, testPage, harnessPage }) => {
      await open(page, testPage, viewport, 'grid-cols-section');
      const grids = await measureGrids(page);
      const counted = (names: string[]) => Object.fromEntries(names.map(name => [name, grids[name].columns]));

      const names = Object.keys(GRID_SHAPES);
      const expected = Object.fromEntries(names.map(name => [`gc ${name}`, GRID_SHAPES[name].columns[viewport]]));
      expect.soft(counted(Object.keys(expected))).toEqual(expected);
      // the prebuilt harness loads an app's classes before the library's, so there the library's tablet count wins
      const others = Object.entries(OTHERS).filter(([name]) => name !== 'gc-class' || harnessPage.includes('tailwind'));
      expect.soft(counted(others.map(([name]) => name))).toEqual(Object.fromEntries(others.map(([name, columns]) => [name, columns[viewport]])));

      // autoFit keeps the widths no count is set for
      for (const [name, columns] of Object.entries(FIT)) {
        const own = grids['gc-fit'].columns;
        if (name === 'gc-fit-tablet' && viewport === 375) expect.soft(grids[name].columns, name).toBeLessThanOrEqual(2);
        else expect.soft(grids[name].columns, name).toBe(columns[viewport] ?? own);
      }

      // equal columns that end at the grid's edge, also with a long word in one
      expect.soft(Object.keys(expected).filter(name => grids[name].spread > 0.1 || Math.abs(grids[name].rest) > 0.5)).toEqual([]);

      for (const [name, columns] of Object.entries(DIVIDED)) {
        const { columns: count, lines } = grids[name];
        expect.soft({ name, count, ...lines }).toEqual({
          name, count: columns[viewport], cells: lines.cells, outlined: lines.cells, gaps: columns[viewport] > 1 ? [1] : [], others: [],
        });
      }
      expect(await sideways(page)).toBe(0);
    });
  }
});
