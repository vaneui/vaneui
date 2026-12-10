import { test, expect, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['TextareaAutosizeFixtures'] });

// Textarea autosize: rows as its minimum (fixtures: TextareaAutosizeFixtures in
// e2e/fixtures/test-fixtures.tsx).

const height = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error('element has no box');
  return rect.height;
};

const open = async (page: Page, testPage: string) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="textarea-autosize-section"]');
};

test.describe('Textarea autosize with rows', () => {
  test.beforeEach(async ({ page, testPage }) => open(page, testPage));

  test('starts as tall as the same box without autosize', async ({ page }) => {
    for (const rows of [2, 4]) {
      const autosize = await height(page.getByTestId(`autosize-rows-${rows}`));
      const plain = await height(page.getByTestId(`plain-rows-${rows}`));
      expect(Math.abs(autosize - plain)).toBeLessThan(1);
    }
    expect(await height(page.getByTestId('autosize-rows-4')))
      .toBeGreaterThan(await height(page.getByTestId('autosize-rows-2')) + 30);
  });

  test('grows past its rows with the text', async ({ page }) => {
    const textarea = page.getByTestId('autosize-rows-2');
    const before = await height(textarea);
    await textarea.fill('1\n2\n3\n4\n5\n6');
    expect(await height(textarea)).toBeGreaterThan(before * 2);
  });
});
