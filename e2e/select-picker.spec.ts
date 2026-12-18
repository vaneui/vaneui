import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SelectPlacementFixtures', 'SelectInModalFixtures', 'form-controls-section'] });

// The picker's own box only exists under `appearance: base-select`, so the file skips elsewhere.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  const supported = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
  test.skip(!supported, 'engine keeps the OS-drawn picker; the @supports block never applies');
});

/** Union box of the laid-out options — the picker's own rect is not exposed to script. */
async function optionsBox(page: Page, testid: string) {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`) as HTMLSelectElement;
    const rects = [...el.querySelectorAll('option')]
      .map((o) => o.getBoundingClientRect())
      .filter((r) => r.height > 0);
    const select = el.getBoundingClientRect();
    return {
      selectTop: select.top,
      selectBottom: select.bottom,
      top: Math.min(...rects.map((r) => r.top)),
      bottom: Math.max(...rects.map((r) => r.bottom)),
      spaceAbove: select.top,
      spaceBelow: innerHeight - select.bottom,
    };
  }, testid);
}

test.describe('Select picker placement', () => {
  // UA try-order is most-block-size: it took the roomier side, not the first side that fits
  test('opens below the field when the list fits below', async ({ page }) => {
    await page.locator('[data-testid="select-place-mid"]').click();

    const box = await optionsBox(page, 'select-place-mid');
    // guard the premise: this only proves anything while there IS room on both sides
    expect(box.spaceBelow).toBeGreaterThan(box.bottom - box.top);
    expect(box.spaceAbove).toBeGreaterThan(box.spaceBelow);
    expect(box.top).toBeGreaterThanOrEqual(box.selectBottom - 1);

    await page.keyboard.press('Escape');
  });

  test('still flips above when there is no room below', async ({ page }) => {
    await page.locator('[data-testid="select-place-bottom"]').click();

    const box = await optionsBox(page, 'select-place-bottom');
    expect(box.spaceBelow).toBeLessThan(box.bottom - box.top);
    expect(box.bottom).toBeLessThanOrEqual(box.selectTop + 1);

    await page.keyboard.press('Escape');
  });

  // U-2: with a little room below, the list squeezed in there (one option and a half, scrolling)
  // instead of opening above, where all five fit
  test('opens above when only a sliver of the list fits below', async ({ page }) => {
    await page.locator('[data-testid="select-place-low"]').click();

    const box = await optionsBox(page, 'select-place-low');
    const room = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="select-place-low"]') as HTMLSelectElement;
      const rects = [...el.querySelectorAll('option')].map((o) => o.getBoundingClientRect());
      return { count: rects.length };
    });
    // the premise: some room below, far less than the whole list
    expect(box.spaceBelow).toBeGreaterThan(20);
    expect(box.spaceBelow).toBeLessThan(box.bottom - box.top);
    expect(room.count).toBe(5);
    expect(box.bottom).toBeLessThanOrEqual(box.selectTop + 1);
    expect(box.top).toBeGreaterThanOrEqual(0);

    await page.keyboard.press('Escape');
  });

  test('a long list stays below when 12rem of it fits there', async ({ page }) => {
    await page.locator('[data-testid="select-place-long"]').click();

    const box = await optionsBox(page, 'select-place-long');
    expect(box.spaceBelow).toBeGreaterThan(192 + 16);
    expect(box.spaceAbove).toBeGreaterThan(box.spaceBelow);
    expect(box.top).toBeGreaterThanOrEqual(box.selectBottom - 1);

    await page.keyboard.press('Escape');
  });
});

// U-3: the browser closes the list after the key has gone through the page, so the Modal's own
// Escape handler saw it too and closed the dialog with everything typed in it
test.describe('Select picker in a Modal', () => {
  test('Escape closes the open list and leaves the dialog open; the next Escape closes the dialog', async ({ page }) => {
    await page.locator('[data-testid="sim-open"]').click();
    const modal = page.locator('[data-testid="sim-modal"]');
    await expect(modal).toBeVisible();
    await page.locator('[data-testid="sim-email"]').fill('someone@example.com');

    const role = page.locator('[data-testid="sim-role"]');
    await role.click();
    await expect.poll(() => role.evaluate((el) => el.matches(':open'))).toBe(true);

    await page.keyboard.press('Escape');
    await expect.poll(() => role.evaluate((el) => el.matches(':open'))).toBe(false);
    await expect(modal).toBeVisible();
    await expect(page.locator('[data-testid="sim-email"]')).toHaveValue('someone@example.com');

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });
});

test.describe('Select picker appearance', () => {
  // an option is a child of the field, so it inherits --bg-color/--text-color
  test('a filled Select paints a filled list', async ({ page }) => {
    const filled = page.locator('[data-testid="select-filled"]');
    const plain = page.locator('[data-testid="select-default"]');

    const filledOption = filled.locator('option[value="a"]');
    const plainOption = plain.locator('option[value="a"]');

    expect(await getStyle(filledOption, 'background-color'))
      .toBe(await getStyle(filled, 'background-color'));
    expect(await getStyle(filledOption, 'color')).toBe(await getStyle(filled, 'color'));

    // and it is genuinely a different list from the default one
    expect(await getStyle(filledOption, 'background-color'))
      .not.toBe(await getStyle(plainOption, 'background-color'));
  });

  test('the picker surface matches the field it belongs to', async ({ page }) => {
    const pickerBg = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate(
        (el) => getComputedStyle(el, '::picker(select)').backgroundColor,
      );

    expect(await pickerBg('select-filled')).toBe(
      await getStyle(page.locator('[data-testid="select-filled"]'), 'background-color'),
    );
    expect(await pickerBg('select-filled')).not.toBe(await pickerBg('select-default'));
  });

  // the picker is a pseudo-element, so the shape prop's class cannot reach it
  test('a sharp Select opens a sharp list', async ({ page }) => {
    const pickerRadius = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate(
        (el) => getComputedStyle(el, '::picker(select)').borderTopLeftRadius,
      );

    expect(await pickerRadius('select-sharp')).toBe('0px');
    expect(await getStyle(
      page.locator('[data-testid="select-sharp"] option').first(), 'border-top-left-radius',
    )).toBe('0px');

    // rounded is unchanged, and pill deliberately keeps it: the field's own radius is
    // effectively infinite and would swallow the option rows
    expect(parseFloat(await pickerRadius('select-rounded'))).toBeGreaterThan(0);
    expect(await pickerRadius('select-pill')).toBe(await pickerRadius('select-rounded'));
  });

  // 1.10.0 painted the highlighted option of an outline field in the list's own color (an outline
  // field does not tint on hover, and its options inherited that), so keyboard focus was invisible
  test('the option under the pointer or keyboard focus is tinted on an outline field', async ({ page }) => {
    const select = page.locator('[data-testid="select-default"]');
    const optionBg = (value: string) => getStyle(select.locator(`option[value="${value}"]`), 'background-color');
    const list = await select.evaluate((el) => getComputedStyle(el, '::picker(select)').backgroundColor);
    await select.click();
    // the picker opens with keyboard focus on the selected option
    expect(await optionBg('a')).not.toBe(list);
    await select.locator('option[value="b"]').hover();
    const hovered = await optionBg('b');
    expect(hovered).not.toBe(list);
    // the hover tint of the field's appearance (primary), the one a Menu item shows
    const tint = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--color-bg-hover-primary)';
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    });
    expect(hovered).toBe(tint);
    await page.keyboard.press('Escape');
  });

  // ghost resolves --bg-color to transparent, which would let the page show through the list
  test('a ghost Select falls back to an opaque surface', async ({ page }) => {
    const ghost = page.locator('[data-testid="select-ghost"]');
    expect(await getStyle(ghost, 'background-color')).toBe('rgba(0, 0, 0, 0)');

    const pickerBg = await ghost.evaluate(
      (el) => getComputedStyle(el, '::picker(select)').backgroundColor,
    );
    expect(pickerBg).not.toBe('rgba(0, 0, 0, 0)');
    expect(await getStyle(ghost.locator('option[value="a"]'), 'background-color'))
      .not.toBe('rgba(0, 0, 0, 0)');
  });

  // a placeholder pinned to --color-text-secondary sat at 1.58:1 on a filled list
  test('a disabled option stays legible on a filled list', async ({ page }) => {
    const placeholder = page.locator('[data-testid="select-filled"] option[value=""]');
    const enabled = page.locator('[data-testid="select-filled"] option[value="a"]');

    expect(await getStyle(placeholder, 'color')).not.toBe(await getStyle(enabled, 'color'));

    const contrast = await placeholder.evaluate((el) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d')!;
      const toRgb = (c: string): [number, number, number] => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };
      const lum = ([r, g, b]: [number, number, number]) =>
        [r, g, b]
          .map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          })
          .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
      const fg = lum(toRgb(getComputedStyle(el).color));
      const bg = lum(toRgb(getComputedStyle(el.parentElement!).backgroundColor));
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    });
    expect(contrast).toBeGreaterThan(2.5);
  });
});
