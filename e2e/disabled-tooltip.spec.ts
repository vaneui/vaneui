import { test, expect, middleOnScreen, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['DisabledPointerFixtures'] });

// A disabled control keeps the pointer, so a Tooltip can say why. Engines differ, so it runs in each.

/** A toggle's <input> takes the Tooltip's handlers; a segment's radio covers the segment. */
const POINTED = '.vane-button, .vane-icon-button, .vane-nav-link, .vane-menu-item, .vane-chip, .vane-badge, .vane-code, .vane-kbd, .vane-mark, .vane-checkbox, .vane-radio, .vane-switch, .vane-segmented-control-input';

const CASES = ['button-disabled', 'button-loading', 'icon-button-disabled', 'icon-button-loading', 'nav-link-disabled', 'menu-item-disabled'];

/** The other components that take `disabled`, and the toggles on their own. */
const FAMILY_CASES = [
  'chip-clickable-disabled', 'chip-button-disabled', 'chip-link-disabled', 'badge-button-disabled', 'badge-link-disabled',
  'code-button-disabled', 'code-link-disabled', 'kbd-disabled', 'mark-disabled', 'modal-close-disabled',
  'checkbox-disabled', 'radio-disabled', 'switch-disabled',
];

/** Off by a <fieldset disabled>, by it and the prop at once, or inside a Label with a Tooltip. */
const TOGGLE_CASES = [
  'checkbox-fieldset', 'checkbox-both', 'radio-fieldset', 'radio-both', 'switch-fieldset', 'switch-both',
  'label-checkbox-disabled', 'label-checkbox-fieldset', 'label-radio-disabled', 'label-radio-fieldset',
  'label-switch-disabled', 'label-switch-fieldset',
];

/** A Button and a Chip as a <button> off by a <fieldset disabled>, and a segment by its prop and a fieldset. */
const FIELDSET_CASES = ['button-fieldset', 'chip-button-fieldset', 'segment-disabled', 'segment-fieldset'];

/** Cases with no way to say they are off but the theme's own mark: a Kbd or Mark is no control. */
const OFF_BY_DATA_ONLY = new Set(['kbd-disabled', 'mark-disabled']);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="disabled-pointer-section"]');
});

/** Hovers the off twin and its enabled twin of a `data-pt-case` row: each one's Tooltip opens. */
async function expectTooltipsOpen(page: Page, id: string) {
  const row = page.locator(`[data-pt-case="${id}"]`);
  // natively disabled, else aria-disabled says so; a Kbd or a Mark is no control and has only data-disabled
  const off = row.locator('[data-pt="off"]').locator(POINTED).first();
  expect(await off.evaluate((el, dataOnly) => el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'
    || (dataOnly && el.getAttribute('data-disabled') === 'true'), OFF_BY_DATA_ONLY.has(id)), 'the case is off').toBe(true);
  for (const twin of ['enabled', 'off'] as const) {
    await page.mouse.move(0, 0);
    const tip = page.getByTestId(`pt-${id}-${twin}`);
    await expect(tip, `the ${twin} twin's tooltip before the pointer comes`).toBeHidden();
    const point = await middleOnScreen(page, row.locator(`[data-pt="${twin}"]`).locator(POINTED).first());
    await page.mouse.move(point.x, point.y);
    await expect(tip, `the ${twin} twin's tooltip under the pointer`).toBeVisible({ timeout: 3000 });
  }
}

test.describe('A disabled or loading Button, IconButton, NavLink or MenuItem and the pointer', () => {
  for (const id of CASES) {
    test(`${id}: a Tooltip around it opens on hover`, async ({ page }) => {
      await expectTooltipsOpen(page, id);
    });
  }
});

test.describe('A disabled Chip, Badge, Code, Kbd, Mark, ModalCloseButton, Checkbox, Radio or Switch and the pointer', () => {
  for (const id of FAMILY_CASES) {
    test(`${id}: a Tooltip around it opens on hover`, async ({ page }) => {
      await expectTooltipsOpen(page, id);
    });
  }
});

test.describe('A Checkbox, Radio or Switch off by a <fieldset disabled>, or in a Label, and the pointer', () => {
  for (const id of TOGGLE_CASES) {
    test(`${id}: a Tooltip around it opens on hover`, async ({ page }) => {
      await expectTooltipsOpen(page, id);
    });
  }
});

test.describe('A Button, a Chip rendered as a <button> or a segment off by a <fieldset disabled>, a disabled segment, and the pointer', () => {
  for (const id of FIELDSET_CASES) {
    test(`${id}: a Tooltip around it opens on hover`, async ({ page }) => {
      await expectTooltipsOpen(page, id);
    });
  }
});
