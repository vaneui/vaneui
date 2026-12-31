import { test, expect, getStyle, type Page } from './base';
import {
  APP_LISTS, LIST_MARKERS, LIST_WRAPPERS, NESTED_MARKERS, PROVIDER_MARKERS, PROVIDER_NUMBERS,
} from './fixtures/list-marker-fixtures';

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

/** The markers of the nested Lists at `at`, from the outer one in: `disc > circle > square`. */
async function nestedMarkers(page: Page, at: string) {
  const styles = await page.locator(`[data-testid^="${at}/"]`).evaluateAll(lists => lists.map(list => getComputedStyle(list).listStyleType));
  return styles.join(' > ');
}
const allNested = async (page: Page, prefix: string, names: readonly string[]): Promise<Record<string, string>> =>
  Object.fromEntries(await Promise.all(names.map(async name => [name, await nestedMarkers(page, `${prefix} ${name}`)])));

/** A disc and a number take the marker of their level in a List that is nested once, and in one nested twice. */
const NESTED_ONCE = { ...LIST_MARKERS, listDisc: 'circle', listDecimal: 'lower-alpha' };
const PLACES = { 'in-bullets': NESTED_ONCE, 'in-numbers': NESTED_ONCE, third: { ...NESTED_ONCE, listDisc: 'square' } };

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

  test(`listDisc and listDecimal on a List ${where} change per level too, in each other as well`, async ({ page }) => {
    expect(await allNested(page, `lm-${by}`, Object.keys(NESTED_MARKERS))).toEqual(NESTED_MARKERS);
  });

  for (const [place, drawn] of Object.entries(PLACES)) {
    test(`a marker prop on a List ${where}: a disc and numbers follow the level, any other marker wins (${place})`, async ({ page }) => {
      const id = (marker: string) => `lm-${by}-${place}-${marker}`;
      const expected = Object.fromEntries(Object.entries(drawn).map(([prop, marker]) => [id(prop), marker]));
      expect(await markers(page, Object.keys(LIST_MARKERS).map(id))).toEqual(expected);
    });
  }
}

test('a marker from a provider leaves the levels as they are', async ({ page }) => {
  expect(await allNested(page, 'lm-provider', Object.keys(PROVIDER_MARKERS))).toEqual(PROVIDER_MARKERS);
});

// Apart from the others: an app that updates sees a change here, 1.20.2 drew bullets below the first level.
test('listDecimal from a provider numbers every level, as the prop does', async ({ page }) => {
  expect(await nestedMarkers(page, `lm-provider ${PROVIDER_NUMBERS}`)).toBe('decimal > lower-alpha > lower-roman');
});

test.describe('the CSS of an app decides the markers of nested Lists', () => {
  const NONE = Object.fromEntries(APP_LISTS.map(props => [props, 'none > none > none']));
  const drawn = (page: Page, how: string) => allNested(page, `lm-app-${how}`, APP_LISTS);

  /** Outside any layer, and in a layer of the app's own, which comes after the library's. */
  const PLACED = { 'outside any layer': (css: string) => css, 'in a layer of its own': (css: string) => `@layer app { ${css} }` };

  for (const [place, wrap] of Object.entries(PLACED)) {
    test(`a class on or around the outer List takes the markers away, ${place}`, async ({ page }) => {
      await page.addStyleTag({ content: wrap('.toc, .toc ul, .toc ol { list-style: none }') });
      // around it, the outer List is one of the lists in the class
      expect(await drawn(page, 'around')).toEqual(NONE);
      expect(await drawn(page, 'on')).toEqual(NONE);
    });

    test(`a class from a provider's extraClasses does, ${place}`, async ({ page }) => {
      await page.addStyleTag({ content: wrap('.no-marker { list-style: none }') });
      expect(await drawn(page, 'extra')).toEqual(NONE);
    });
  }

  test('a rule for every list does, by the names of the elements alone', async ({ page }) => {
    await page.addStyleTag({ content: 'ul, ol { list-style: none }' });
    expect(await drawn(page, 'around')).toEqual(NONE);
    expect(new Set(Object.values(await allNested(page, 'lm-item', Object.keys(NESTED_MARKERS))).flatMap(text => text.split(' > ')))).toEqual(new Set(['none']));
  });

  test('a rule for the bullets leaves the numbers', async ({ page }) => {
    await page.addStyleTag({ content: '.toc, .toc ul { list-style: none }' });
    expect(await drawn(page, 'on')).toEqual({ ...NONE, [APP_LISTS[2]]: 'none > lower-alpha > lower-roman' });
  });
});

test('a List without a marker prop keeps the marker of its level under one that has it, and under an icon', async ({ page }) => {
  expect(await markers(page, ['lm-below-decimal', 'lm-below-icon'])).toEqual({ 'lm-below-decimal': 'circle', 'lm-below-icon': 'circle' });
});
