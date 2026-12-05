import { test, expect, getStyle, type Locator, type Page } from './base';

// Field states the stylesheet draws without a prop: the :user-invalid danger look
// (fixtures: ColorAndFieldFixtures in e2e/fixtures/test-fixtures.tsx).

const byId = (page: Page, id: string) => page.getByTestId(id);

/** The colours that make up the invalid look: the border (Checkbox, Radio, Switch) and the
 *  inset ring (Input, Textarea, Select). */
async function look(locator: Locator) {
  return locator.evaluate(el => {
    const cs = getComputedStyle(el);
    return { border: cs.borderTopColor, ring: cs.boxShadow };
  });
}

/** Types a character and deletes it, then leaves the field: the user emptied it. */
async function typeAndClear(page: Page, locator: Locator) {
  await locator.focus();
  await page.keyboard.type('a');
  await page.keyboard.press('Backspace');
  await locator.blur();
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="user-invalid-section"]');
  // the fields ease their colours; read the end state at once
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
});

test.describe(':user-invalid', () => {
  test('an untouched required field keeps its normal look', async ({ page }) => {
    expect(await look(byId(page, 'uinv-input'))).toEqual(await look(byId(page, 'uinv-plain')));
    expect(await look(byId(page, 'uinv-checkbox'))).toEqual(await look(byId(page, 'uinv-checkbox-plain')));
    expect(await look(byId(page, 'uinv-input'))).not.toEqual(await look(byId(page, 'uinv-forced')));
    expect(await byId(page, 'uinv-input').evaluate(el => el.matches(':invalid'))).toBe(true);
  });

  test('a required text field the user empties takes the look of the invalid prop', async ({ page }) => {
    for (const [id, forced] of [['uinv-input', 'uinv-forced'], ['uinv-input-section', 'uinv-forced'], ['uinv-textarea', 'uinv-textarea-forced']]) {
      const field = byId(page, id);
      await typeAndClear(page, field);
      expect(await field.evaluate(el => el.matches(':user-invalid')), id).toBe(true);
      expect(await look(field), id).toEqual(await look(byId(page, forced)));
    }
  });

  test('a value of the wrong type is invalid, and fixing it brings the normal look back', async ({ page }) => {
    const email = byId(page, 'uinv-email');
    const normal = await look(email);
    await email.focus();
    await page.keyboard.type('not an address');
    await email.blur();
    expect(await look(email)).toEqual(await look(byId(page, 'uinv-forced')));
    await email.fill('ada@example.com');
    await email.blur();
    expect(await look(email)).toEqual(normal);
  });

  test('a required Checkbox or Switch the user unchecks turns danger', async ({ page }) => {
    for (const [id, forced] of [['uinv-checkbox', 'uinv-checkbox-forced'], ['uinv-switch', 'uinv-switch-forced']]) {
      const control = byId(page, id);
      // the keyboard: a click on a checked bare Checkbox lands on its check mark
      await control.press('Space');
      await control.press('Space');
      expect(await control.isChecked(), id).toBe(false);
      expect(await control.evaluate(el => el.matches(':user-invalid')), id).toBe(true);
      expect(await look(control), id).toEqual(await look(byId(page, forced)));
    }
  });

  test('a submit attempt marks the Select and the radio group, and the Select chevron follows', async ({ page }) => {
    const select = byId(page, 'uinv-select');
    const chevron = page.locator('[data-testid="uinv-select"] ~ .vane-select-chevron');
    const forcedChevron = page.locator('[data-testid="uinv-select-forced"] ~ .vane-select-chevron');
    const restingChevron = await getStyle(chevron, 'color');
    expect(restingChevron).not.toBe(await getStyle(forcedChevron, 'color'));

    await byId(page, 'uinv-form').evaluate((form: HTMLFormElement) => form.requestSubmit());

    expect(await look(select)).toEqual(await look(byId(page, 'uinv-select-forced')));
    expect(await getStyle(chevron, 'color')).toBe(await getStyle(forcedChevron, 'color'));
    for (const id of ['uinv-radio-a', 'uinv-radio-b']) {
      expect(await look(byId(page, id)), id).toEqual(await look(byId(page, 'uinv-radio-forced')));
    }
    // a field with no constraint stays as it was
    expect(await look(byId(page, 'uinv-plain'))).not.toEqual(await look(byId(page, 'uinv-forced')));
  });

  test('CSS sets no aria-invalid and adds no error icon: those come with the prop', async ({ page }) => {
    const field = byId(page, 'uinv-input');
    await typeAndClear(page, field);
    expect(await field.getAttribute('aria-invalid')).toBeNull();
    expect(await field.locator('xpath=..').locator('.vane-input-error-icon').count()).toBe(0);
    expect(await byId(page, 'uinv-forced').getAttribute('aria-invalid')).toBe('true');
  });

  test('the invalid prop forces the look on a field that passes its constraints', async ({ page }) => {
    const forced = byId(page, 'uinv-forced');
    expect(await forced.evaluate(el => el.matches(':valid'))).toBe(true);
    const danger = await forced.evaluate(el => {
      const s = document.createElement('span');
      s.style.color = 'var(--color-text-danger)';
      el.parentElement!.appendChild(s);
      const c = getComputedStyle(s).color;
      s.remove();
      return c;
    });
    expect((await look(forced)).ring).toContain(danger);
  });
});
