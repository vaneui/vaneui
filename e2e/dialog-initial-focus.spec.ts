import { test, expect, waitForFocusIn, type Page } from './base';

// A person who opens "Invite a teammate" and types is typing the address, not pressing Close.

test.use({ sections: ['DialogFocusFixtures'] });

const dialog = (page: Page) => page.getByTestId('df-dialog');
const target = (page: Page) => page.getByTestId('df-target');
const close = (page: Page) => dialog(page).getByRole('button', { name: 'Close' });

/** Opens a dialog of the fixture from the middle of the page, which must stay where it is. */
async function open(page: Page, kind: string) {
  const opener = page.getByTestId(`df-open ${kind}`);
  await opener.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await opener.click();
  await waitForFocusIn(dialog(page));
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
}

async function dismiss(page: Page) {
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
}

/** Every scroll position in the dialog and around it, the page aside. */
const scrolled = (page: Page) => dialog(page).evaluate((el) => {
  const boxes: Element[] = [el, ...el.querySelectorAll('*')];
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) boxes.push(up);
  return boxes.map(box => box.scrollTop).filter(Boolean);
});

test.beforeEach(async ({ page, testPage }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="dialog-focus-section"]');
});

test.describe('A dialog with a form control opens on it', () => {
  for (const kind of ['input', 'textarea', 'editor', 'after controls to pass over', 'above a long text', 'popup']) {
    test(`and typing goes into it: ${kind}`, async ({ page }) => {
      await open(page, kind);
      await expect(target(page)).toBeFocused();
      await page.keyboard.type('ada');
      expect(await target(page).evaluate(el => (el as HTMLInputElement).value ?? el.textContent)).toBe('ada');
      expect(await scrolled(page)).toEqual([]);
    });
  }

  for (const kind of ['select', 'checkbox', 'radio, one checked', 'radio, none checked']) {
    test(kind, async ({ page }) => {
      await open(page, kind);
      await expect(target(page)).toBeFocused();
    });
  }
});

test.describe('A dialog opens where it did', () => {
  test('with a field below a long text: at its top, on Close', async ({ page }) => {
    await open(page, 'below a long text');
    await expect(close(page)).toBeFocused();
    await expect(close(page)).toBeInViewport();
    await expect(target(page)).not.toBeInViewport();
    expect(await scrolled(page)).toEqual([]);
  });

  test('without a field: on Close, or on the dialog when nothing takes focus', async ({ page }) => {
    await open(page, 'no field');
    await expect(close(page)).toBeFocused();
    await dismiss(page);
    await open(page, 'nothing');
    await expect(dialog(page)).toBeFocused();
  });

  test('with `initialFocus` or `autoFocus`: on the element they name', async ({ page }) => {
    await open(page, 'initialFocus');
    await expect(page.getByTestId('df-initial')).toBeFocused();
    await dismiss(page);
    await open(page, 'autoFocus');
    await expect(target(page)).toBeFocused();
  });
});

test.describe('A dialog that opens as a skeleton', () => {
  const load = (page: Page) => page.evaluate(() => (window as unknown as { __dfLoaded: () => void }).__dfLoaded());

  test('moves the focus to its field when it has loaded', async ({ page }) => {
    await open(page, 'skeleton');
    await expect(close(page)).toBeFocused();
    await load(page);
    await expect(target(page)).toBeFocused();
  });

  test('leaves the focus where the person moved it meanwhile', async ({ page }) => {
    await open(page, 'skeleton');
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('df-help')).toBeFocused();
    await load(page);
    await expect(target(page)).toBeVisible();
    await page.waitForTimeout(200);
    await expect(page.getByTestId('df-help')).toBeFocused();
  });
});
