import { test, expect, popupsSettled, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PointerTriggerFixtures'] });

// A press is a pointer over the trigger, a focus and a click. A popup that opens on two of them opens once.

const trigger = (page: Page, id: string) => page.getByTestId(`ta-${id}`);
const popup = (page: Page, id: string) => page.getByTestId(`ta-${id}-popup`);

/** Longer than a popup takes to open or close, focus and settle. */
const settle = async (page: Page) => {
  await page.waitForTimeout(400);
  await popupsSettled(page);
};

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await trigger(page, 'focus-button').waitFor();
});

for (const id of ['focus-button', 'focus-input']) {
  test(`${id}: the first click opens the popup and the second closes it`, async ({ page }) => {
    await trigger(page, id).click();
    await settle(page);
    await expect(popup(page, id)).toBeVisible();
    await trigger(page, id).click();
    await settle(page);
    await expect(popup(page, id)).toBeHidden();
    await trigger(page, id).click();
    await settle(page);
    await expect(popup(page, id)).toBeVisible();
  });

  test(`${id}: the focus alone opens it, and Escape leaves it closed`, async ({ page }) => {
    await trigger(page, id).focus();
    await settle(page);
    await expect(popup(page, id)).toBeVisible();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect(popup(page, id)).toBeHidden();
    await expect(trigger(page, id)).toBeFocused();
  });

  test(`${id}: Escape leaves it closed after a click opened it`, async ({ page }) => {
    await trigger(page, id).click();
    await settle(page);
    await expect(popup(page, id)).toBeVisible();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect(popup(page, id)).toBeHidden();
  });
}

test('Escape closes a popup the keyboard opened on a trigger that also opens on hover', async ({ page }) => {
  await trigger(page, 'hover-button').focus();
  await page.keyboard.press('Enter');
  await settle(page);
  await expect(popup(page, 'hover-button')).toBeVisible();
  await page.keyboard.press('Escape');
  await settle(page);
  await expect(popup(page, 'hover-button')).toBeHidden();
  await expect(trigger(page, 'hover-button')).toBeFocused();
});

test('a hover card with handlers of the app stays open while the pointer is in it', async ({ page }) => {
  await trigger(page, 'card').hover();
  await expect(popup(page, 'card')).toBeVisible();
  await popupsSettled(page);
  // straight down into the card, as a hand moves
  const from = (await trigger(page, 'card').boundingBox())!;
  const to = (await page.getByTestId('ta-card-action').boundingBox())!;
  const x = Math.max(from.x, to.x) + 4;
  await page.mouse.move(x, from.y + from.height / 2);
  await page.mouse.move(x, to.y + to.height / 2, { steps: 12 });
  await settle(page);
  await expect(popup(page, 'card')).toBeVisible();
  await expect(page.getByTestId('ta-card-log')).toHaveText('enter');

  await page.getByTestId('ta-elsewhere').hover();
  await expect(popup(page, 'card')).toBeHidden();
  await expect(page.getByTestId('ta-card-log')).toHaveText('enter leave');
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });

  test('the first tap opens the popup and the second closes it', async ({ page }) => {
    await trigger(page, 'focus-button').tap();
    await settle(page);
    await expect(popup(page, 'focus-button')).toBeVisible();
    await trigger(page, 'focus-button').tap();
    await settle(page);
    await expect(popup(page, 'focus-button')).toBeHidden();
  });

  test('the first tap opens a popup that also opens on hover', async ({ page }) => {
    await trigger(page, 'hover-button').tap();
    await settle(page);
    await expect(popup(page, 'hover-button')).toBeVisible();
  });
});
