import { test, expect, getFontSize, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PanelWrapperFixtures', 'PageFontFixtures', 'SchemeFixtures'] });

// What a component gets from where it is placed: the panel size of a Card, Modal or Alert behind
// the wrappers a form brings, the UI font on a page with a body font of its own, and the colour
// scheme of the page, not the one the operating system asks for.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="scheme-section"]');
});

const fs = (page: Page, id: string) => getFontSize(page.getByTestId(id));

/** Every Text, Title and List level of a panel's copy reads at the size of the plain copy next to
 *  it. A <form> or <fieldset> between the surface and its copy switched the copy to page sizes,
 *  and so did a second List level and an inline Text in a paragraph. */
async function expectOneCopySize(page: Page, id: string) {
  const title = await fs(page, `${id}-ref-title`);
  const text = await fs(page, `${id}-ref-text`);
  expect(text, 'the panel sets its own copy size').toBeLessThan(16);
  expect(await fs(page, `${id}-form-title`), 'a Title in a form').toBe(title);
  for (const part of ['form-text', 'form-col-text', 'fieldset-text', 'list-1', 'list-2', 'list-3', 'inline-text', 'quote-text']) {
    expect(await fs(page, `${id}-${part}`), part).toBe(text);
  }
}

test.describe('A panel keeps one copy size behind plain wrappers and nested text', () => {
  test('in a Card', async ({ page }) => {
    await expectOneCopySize(page, 'pw-card');
  });

  test('in a Col in a Card', async ({ page }) => {
    await expectOneCopySize(page, 'pw-card-col');
  });

  test('in a Modal', async ({ page }) => {
    await page.getByTestId('pw-modal-open').click();
    await expect(page.getByTestId('pw-modal-ref-text')).toBeVisible();
    await expectOneCopySize(page, 'pw-modal');
  });

  test('in an Alert', async ({ page }) => {
    expect(await fs(page, 'pw-alert-form-text')).toBe(await fs(page, 'pw-alert-text'));
  });
});

test('no component takes the page body font', async ({ page }) => {
  const offenders = await page.getByTestId('page-font-section').evaluate((section) => {
    const pageFont = getComputedStyle(section.querySelector('[data-testid="page-font-sentinel"]')!).fontFamily;
    const shown = Array.from(section.querySelectorAll('*')).filter((el) => {
      if (el.matches('[data-testid="page-font-sentinel"], option')) return false;
      if (el.matches('input:not([type="checkbox"], [type="radio"]), select, textarea')) return true;
      return Array.from(el.childNodes).some(n => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
    });
    return shown
      .filter(el => getComputedStyle(el).fontFamily === pageFont)
      .map(el => `${el.tagName.toLowerCase()}.${Array.from(el.classList).find(c => c.startsWith('vane-')) ?? ''} "${(el.textContent ?? '').trim().slice(0, 30)}"`);
  });
  expect(offenders).toEqual([]);
});

/** The colors every element of a scheme group paints. */
async function colorsOf(page: Page, scheme: string) {
  return page.locator(`[data-scheme="${scheme}"]`).evaluate((root) =>
    [root, ...Array.from(root.querySelectorAll('*'))].map((el) => {
      const s = getComputedStyle(el);
      return [s.color, s.backgroundColor, s.borderTopColor, s.colorScheme].join(' | ');
    }));
}

test('the page decides the colour scheme, not the operating system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  const light = { page: await colorsOf(page, 'page'), lightIsland: await colorsOf(page, 'light'), darkIsland: await colorsOf(page, 'dark') };
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await colorsOf(page, 'page'), 'a page without data-theme stays light').toEqual(light.page);
  expect(await colorsOf(page, 'light'), 'a data-theme="light" island stays light').toEqual(light.lightIsland);
  expect(await colorsOf(page, 'dark'), 'a data-theme="dark" island stays dark').toEqual(light.darkIsland);
  // the fixture shows two schemes: the dark island paints other colors than the light one
  expect(light.darkIsland).not.toEqual(light.lightIsland);
});
