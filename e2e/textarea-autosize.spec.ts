import { test, expect, type Locator, type Page } from './base';

// Textarea autosize: rows as its minimum, and the script fallback of browsers without
// field-sizing (fixtures: TextareaAutosizeFixtures in e2e/fixtures/test-fixtures.tsx).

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

test.describe('Textarea autosize without field-sizing', () => {
  test.beforeEach(async ({ page, testPage }) => {
    // the engines without field-sizing: the support check fails and the box keeps a fixed size
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = ((property: string, value?: string) => (
        String(property).includes('field-sizing') ? false : value === undefined ? supports(property) : supports(property, value)
      )) as typeof CSS.supports;
      document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = 'textarea { field-sizing: fixed !important; }';
        document.head.append(style);
      });
    });
    await open(page, testPage);
  });

  test('fits the text again after a form reset', async ({ page }) => {
    const textarea = page.getByTestId('autosize-reset');
    const full = await height(textarea);
    await textarea.fill('x');
    expect(await height(textarea)).toBeLessThan(full - 20);
    await page.getByTestId('autosize-form').evaluate(form => (form as HTMLFormElement).reset());
    await expect.poll(() => height(textarea)).toBeCloseTo(full, 0);
  });

  test('fits the text again when its width changes', async ({ page }) => {
    const textarea = page.getByTestId('autosize-width');
    const wide = await height(textarea);
    await page.getByTestId('autosize-width-box').evaluate(el => { (el as HTMLElement).style.width = '160px'; });
    await expect.poll(async () => textarea.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
    expect(await height(textarea)).toBeGreaterThan(wide * 1.5);
  });

  test('fits the text when it is shown after being hidden', async ({ page }) => {
    await page.getByTestId('autosize-hidden-box').evaluate(el => el.removeAttribute('hidden'));
    const reference = await height(page.getByTestId('autosize-shown'));
    await expect.poll(() => height(page.getByTestId('autosize-hidden'))).toBeCloseTo(reference, 0);
  });

  test('keeps the scroll position of its container while the user types', async ({ page }) => {
    const textarea = page.getByTestId('autosize-scroll');
    const scroller = page.getByTestId('autosize-scroller');
    await textarea.evaluate(el => {
      const area = el as HTMLTextAreaElement;
      area.focus();
      const at = area.value.indexOf('Line 29');
      area.setSelectionRange(at, at);
    });
    await scroller.evaluate(el => { el.scrollTop = el.scrollHeight; });
    const before = await scroller.evaluate(el => el.scrollTop);
    expect(before).toBeGreaterThan(300);
    await page.keyboard.type('abc');
    expect(Math.abs(await scroller.evaluate(el => el.scrollTop) - before)).toBeLessThan(2);
  });
});
