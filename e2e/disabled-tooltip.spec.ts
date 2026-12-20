import { test, expect, middleOnScreen } from './base';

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

/** The control a Tooltip case wraps. */
const POINTED = '.vane-button, .vane-icon-button, .vane-nav-link, .vane-menu-item';

const CASES = ['button-disabled', 'button-loading', 'icon-button-disabled', 'icon-button-loading', 'nav-link-disabled', 'menu-item-disabled'];

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="disabled-pointer-section"]');
});

test.describe('A disabled or loading Button, IconButton, NavLink or MenuItem and the pointer', () => {
  for (const id of CASES) {
    test(`${id}: a Tooltip around it opens on hover`, async ({ page }) => {
      const row = page.locator(`[data-pt-case="${id}"]`);
      // the case is off: a native <button> is disabled, else aria-disabled says so
      const off = row.locator('[data-pt="off"]').locator(POINTED).first();
      expect(await off.evaluate(el => (el as HTMLButtonElement).disabled === true || el.getAttribute('aria-disabled') === 'true'), 'the case is off').toBe(true);
      for (const twin of ['enabled', 'off'] as const) {
        await page.mouse.move(0, 0);
        const tip = page.getByTestId(`pt-${id}-${twin}`);
        await expect(tip, `the ${twin} twin's tooltip before the pointer comes`).toBeHidden();
        const point = await middleOnScreen(page, row.locator(`[data-pt="${twin}"]`).locator(POINTED).first());
        await page.mouse.move(point.x, point.y);
        await expect(tip, `the ${twin} twin's tooltip under the pointer`).toBeVisible({ timeout: 3000 });
      }
    });
  }
});
