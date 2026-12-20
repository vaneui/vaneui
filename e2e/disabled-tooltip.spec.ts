import { test, expect, middleOnScreen, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['DisabledPointerFixtures'] });

// A disabled or loading Button, IconButton, NavLink or MenuItem keeps the pointer (its pointer
// events reach it), so a Tooltip around it opens on hover and can say why the action is off. The
// Tooltip opens from `pointerenter`, which reaches a natively disabled <button> where the mouse
// events React listens to do not, and whether an engine sends pointer events to a disabled form
// control is its own: so this runs in every engine (CROSS_ENGINE_SPECS in playwright.config.ts).
// Before 2026-12, `pointer-events: none` on a disabled or loading control kept the pointer off it,
// and a Tooltip around it never opened. Each case sits next to its enabled twin, whose Tooltip
// opening shows the pointer reached the spot. DisabledPointerFixtures (`data-pt-case`).
//
// The same holds for the other components that take `disabled`: a Chip (clickable, a <button> or a
// link), a Badge or Code rendered as a <button> or a link, a Kbd, a Mark and the Modal's close
// button. Until 2026-12 they kept `pointer-events: none` for `disabled` (the DisabledClassMapper of
// interactiveClassMappers), so a Tooltip around one never opened. And a Checkbox, Radio or Switch
// on its own: the Tooltip's handlers go to its <input>, which a disabled toggle took out of the
// pointer's reach (`pointer-events: none`, so its wrapper showed the cursor).

/** The control a Tooltip case wraps: for a toggle, the <input> that takes the Tooltip's handlers. */
const POINTED = '.vane-button, .vane-icon-button, .vane-nav-link, .vane-menu-item, .vane-chip, .vane-badge, .vane-code, .vane-kbd, .vane-mark, .vane-checkbox, .vane-radio, .vane-switch';

const CASES = ['button-disabled', 'button-loading', 'icon-button-disabled', 'icon-button-loading', 'nav-link-disabled', 'menu-item-disabled'];

/** The other components that take `disabled`, and the toggles on their own. */
const FAMILY_CASES = [
  'chip-clickable-disabled', 'chip-button-disabled', 'chip-link-disabled', 'badge-button-disabled', 'badge-link-disabled',
  'code-button-disabled', 'code-link-disabled', 'kbd-disabled', 'mark-disabled', 'modal-close-disabled',
  'checkbox-disabled', 'radio-disabled', 'switch-disabled',
];

/** Cases with no way to say they are off but the theme's own mark: a Kbd or Mark is no control. */
const OFF_BY_DATA_ONLY = new Set(['kbd-disabled', 'mark-disabled']);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="disabled-pointer-section"]');
});

/** Hovers the off twin and its enabled twin of a `data-pt-case` row: each one's Tooltip opens. */
async function expectTooltipsOpen(page: Page, id: string) {
  const row = page.locator(`[data-pt-case="${id}"]`);
  // the case is off: a native <button> or <input> is disabled, else aria-disabled says so (a Kbd
  // or a Mark, which is no control, carries only the theme's data-disabled)
  const off = row.locator('[data-pt="off"]').locator(POINTED).first();
  expect(await off.evaluate((el, dataOnly) => (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true'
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
