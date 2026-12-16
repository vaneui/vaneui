import { test, expect, getColor, getFontSize, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['NarrowContentFixtures'] });

// Text in narrow boxes and nested message blocks.

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="narrow-content-section"]');
});

test.describe('Alert message block one wrapper deeper', () => {
  for (const [name, prefix] of [['Col > Col', 'nc-alert-nested'], ['Row > Col', 'nc-alert-row']] as const) {
    test(`${name}: the title takes the status color and the description the secondary text`, async ({ page }) => {
      expect(await getColor(byId(page, `${prefix}-title`))).toBe(await getColor(byId(page, 'nc-alert-direct-title')));
      expect(await getColor(byId(page, `${prefix}-desc`))).toBe(await getColor(byId(page, 'nc-alert-direct-desc')));
      // the title and the description differ, as they do one wrapper up
      expect(await getColor(byId(page, `${prefix}-title`))).not.toBe(await getColor(byId(page, `${prefix}-desc`)));
    });

    test(`${name}: the text takes the Alert's text size`, async ({ page }) => {
      const direct = await getFontSize(byId(page, 'nc-alert-direct-desc'));
      expect(direct).toBe(14);
      expect(await getFontSize(byId(page, `${prefix}-title`))).toBe(direct);
      expect(await getFontSize(byId(page, `${prefix}-desc`))).toBe(direct);
    });
  }

  test('a Button in the message block keeps its own text', async ({ page }) => {
    const button = byId(page, 'nc-alert-nested-button');
    expect(await getFontSize(button)).toBe(14);
    expect(await getColor(button.locator('.vane-text-run'))).toBe(await getColor(button));
  });

  test('a Card in the message block keeps the look of a Card', async ({ page }) => {
    for (const part of ['first', 'second']) {
      const inAlert = byId(page, `nc-alert-card-${part}`);
      const reference = byId(page, `nc-card-reference-${part}`);
      expect(await getColor(inAlert)).toBe(await getColor(reference));
      expect(await getFontSize(inAlert)).toBe(await getFontSize(reference));
    }
  });
});
