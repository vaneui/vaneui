import { test, expect, getStyle, type Page } from './base';
import { LIST_MARKERS, LIST_WRAPPERS } from './fixtures/list-marker-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ListMarkerFixtures'] });

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="lm-below-icon"]');
});

const markerOf = (page: Page, id: string) => getStyle(page.getByTestId(id), 'list-style-type');

async function markers(page: Page, ids: string[]) {
  return Object.fromEntries(await Promise.all(ids.map(async id => [id, await markerOf(page, id)])));
}

for (const by of LIST_WRAPPERS) {
  const where = { item: 'in a ListItem', col: 'in a Col in a ListItem', card: 'in a Card in a ListItem' }[by];

  test(`a List ${where} changes its marker per level: a disc, a circle, squares`, async ({ page }) => {
    const id = (level: string) => `lm-${by}-${level}`;
    expect(await markers(page, [1, 2, 3, 4].map(level => id(`bullets-${level}`)))).toEqual({
      [id('bullets-1')]: 'disc', [id('bullets-2')]: 'circle', [id('bullets-3')]: 'square', [id('bullets-4')]: 'square',
    });
  });

  test(`a plain HTML list ${where} does too: numbers, letters, roman numerals`, async ({ page }) => {
    const id = (level: string) => `lm-${by}-${level}`;
    expect(await markers(page, ['html-1', 'html-2', 'html-3', 'html-ul'].map(id))).toEqual({
      [id('html-1')]: 'decimal', [id('html-2')]: 'lower-alpha', [id('html-3')]: 'lower-roman', [id('html-ul')]: 'circle',
    });
  });

  for (const place of ['in-bullets', 'in-numbers', 'third']) {
    test(`a marker prop on a List ${where} wins (${place})`, async ({ page }) => {
      const id = (marker: string) => `lm-${by}-${place}-${marker}`;
      const expected = Object.fromEntries(Object.entries(LIST_MARKERS).map(([prop, marker]) => [id(prop), marker]));
      expect(await markers(page, Object.keys(LIST_MARKERS).map(id))).toEqual(expected);
    });
  }
}

test('a List without a marker prop keeps the marker of its level under one that has it, and under an icon', async ({ page }) => {
  expect(await markers(page, ['lm-below-decimal', 'lm-below-icon'])).toEqual({ 'lm-below-decimal': 'circle', 'lm-below-icon': 'circle' });
});
