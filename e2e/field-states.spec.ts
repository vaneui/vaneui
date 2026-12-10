import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ColorAndFieldFixtures'] });

// Field states the stylesheet draws: the :user-invalid danger look, and the width of an autosize
// Input or Select (fixtures: ColorAndFieldFixtures in e2e/fixtures/test-fixtures.tsx).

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

test.describe('autosize on Input and Select', () => {
  const width = async (locator: Locator) => (await locator.boundingBox())!.width;

  /** The width of `text` in the field's own font, and its inline padding. */
  const measure = (locator: Locator, text: string) => locator.evaluate((el, t) => {
    const cs = getComputedStyle(el);
    const probe = document.createElement('span');
    probe.textContent = t;
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    probe.style.font = cs.font;
    document.body.appendChild(probe);
    const textWidth = probe.getBoundingClientRect().width;
    probe.remove();
    return { textWidth, padding: parseFloat(cs.paddingInlineStart) + parseFloat(cs.paddingInlineEnd) };
  }, text);

  test('an Input is as wide as its text and grows as the user types', async ({ page }) => {
    const input = byId(page, 'autosize-input');
    const container = await width(byId(page, 'autosize-field-section'));
    expect(await width(byId(page, 'autosize-input-normal'))).toBeCloseTo(container, 0);
    const before = await width(input);
    const { textWidth, padding } = await measure(input, 'Ada');
    expect(before).toBeLessThan(container / 2);
    expect(before).toBeGreaterThanOrEqual(textWidth + padding - 1);
    await input.focus();
    await page.keyboard.press('End');
    await page.keyboard.type(' Lovelace');
    expect(await width(input)).toBeGreaterThan(before + 20);
  });

  test('an empty Input keeps 4 characters inside its padding, and a placeholder sets its own width', async ({ page }) => {
    const empty = byId(page, 'autosize-input-empty');
    const { textWidth, padding } = await measure(empty, '0000');
    expect(await width(empty)).toBeCloseTo(textWidth + padding, 0);
    const placeholder = byId(page, 'autosize-input-placeholder');
    const own = await measure(placeholder, 'A placeholder of some length');
    expect(await width(placeholder)).toBeGreaterThanOrEqual(own.textWidth + own.padding - 1);
    expect(await width(placeholder)).toBeLessThan(await width(byId(page, 'autosize-input-normal')));
  });

  test('with sections the wrapper fits the field, and the sections stay inside it', async ({ page }) => {
    const input = byId(page, 'autosize-input-sections');
    const wrapper = input.locator('xpath=..');
    const field = (await input.boundingBox())!;
    const box = (await wrapper.boundingBox())!;
    expect(box.width).toBeCloseTo(field.width, 0);
    expect(field.width).toBeLessThan(await width(byId(page, 'autosize-input-normal')) / 2);
    for (const section of await wrapper.locator('.vane-input-section').all()) {
      const s = (await section.boundingBox())!;
      expect(s.x).toBeGreaterThanOrEqual(field.x - 0.5);
      expect(s.x + s.width).toBeLessThanOrEqual(field.x + field.width + 0.5);
    }
    // the value still has its 2 characters of room between the sections
    const { textWidth } = await measure(input, '12');
    const pad = await input.evaluate(el => parseFloat(getComputedStyle(el).paddingInlineStart) + parseFloat(getComputedStyle(el).paddingInlineEnd));
    expect(field.width).toBeGreaterThanOrEqual(pad + textWidth - 1);
  });

  test('a width given to the wrapper widens the field with it, the end section at its edge', async ({ page }) => {
    const input = byId(page, 'autosize-input-sections-wide');
    const field = (await input.boundingBox())!;
    const wrapper = (await input.locator('xpath=..').boundingBox())!;
    const section = (await input.locator('xpath=../span[@data-side="end"]').boundingBox())!;
    expect(wrapper.width).toBeCloseTo(300, 0);
    expect(field.width).toBeCloseTo(300, 0);
    expect(field.x + field.width - (section.x + section.width)).toBeLessThan(20);
  });

  test('an invalid one keeps its error icon inside the field', async ({ page }) => {
    const input = byId(page, 'autosize-input-invalid');
    const field = (await input.boundingBox())!;
    const wrapper = (await input.locator('xpath=..').boundingBox())!;
    const icon = (await input.locator('xpath=../span[contains(@class, "vane-input-error-icon")]').boundingBox())!;
    expect(wrapper.width).toBeCloseTo(field.width, 0);
    expect(icon.x + icon.width).toBeLessThanOrEqual(field.x + field.width + 0.5);
    expect(field.width).toBeLessThan(await width(byId(page, 'autosize-input-normal')) / 2);
  });

  test('a field never grows past its container', async ({ page }) => {
    const narrow = byId(page, 'autosize-input-narrow');
    expect(await width(narrow)).toBeLessThanOrEqual(160.5);
    expect(await width(narrow)).toBeGreaterThan(150);
  });

  test('a Select is as wide as its selected option, with the chevron at its end', async ({ page }) => {
    const select = byId(page, 'autosize-select');
    const normal = await width(byId(page, 'autosize-select-normal'));
    const short = await width(select);
    expect(short).toBeLessThan(normal / 3);
    const chevron = (await select.locator('xpath=../span[contains(@class, "vane-select-chevron")]').boundingBox())!;
    const field = (await select.boundingBox())!;
    expect(chevron.x + chevron.width).toBeLessThanOrEqual(field.x + field.width + 0.5);
    expect(chevron.x).toBeGreaterThan(field.x);
    await select.selectOption('l');
    const long = await width(select);
    const { textWidth } = await measure(select, 'A much longer option label');
    expect(long).toBeGreaterThan(short + textWidth / 2);
    expect((await select.locator('xpath=..').boundingBox())!.width).toBeCloseTo(long, 0);
  });

  test('without field-sizing the field keeps its full width', async ({ page }) => {
    const rules = await page.evaluate(() => {
      const out: { condition: string; width: string }[] = [];
      const walk = (list: CSSRuleList, condition: string) => {
        for (const rule of Array.from(list)) {
          const cond = rule instanceof CSSSupportsRule ? rule.conditionText : condition;
          if ('cssRules' in rule && (rule as CSSGroupingRule).cssRules) walk((rule as CSSGroupingRule).cssRules, cond);
          if (rule instanceof CSSStyleRule && rule.selectorText.includes('.vane-select-wrapper') && rule.selectorText.includes('field-sizing-content')) {
            out.push({ condition: cond.replace(/\s/g, ''), width: rule.style.getPropertyValue('inline-size') });
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, '');
      return out;
    });
    expect(rules).toContainEqual({ condition: 'not(field-sizing:content)', width: '100%' });
    expect(rules).toContainEqual({ condition: '(field-sizing:content)', width: 'fit-content' });
  });
});
