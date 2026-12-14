import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['BlockLayoutPropsFixtures'] });

// minHDvh / hDvh, textBalance / textPretty, flex1 and noShrink on Text and Divider, truncate and
// minW0 on Code, alignSelf on a sectioned Input, cursor on Col, srOnly on Radio.

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

test.beforeEach(async ({ page, testPage }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="block-props-section"]');
});

test.describe('Viewport height', () => {
  test('minHDvh makes a box at least as tall as the viewport', async ({ page }) => {
    const el = byId(page, 'bp-min-h-dvh');
    expect(await getStyle(el, 'min-height')).toBe('720px');
    expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(720);
  });

  test('hDvh makes a box exactly as tall as the viewport', async ({ page }) => {
    const el = byId(page, 'bp-h-dvh');
    expect(await getStyle(el, 'height')).toBe('720px');
    expect(await getStyle(el, 'max-height')).toBe('none');
  });
});

test.describe('Text wrap', () => {
  test('textBalance and textPretty set text-wrap', async ({ page }) => {
    expect(await getStyle(byId(page, 'bp-balance'), 'text-wrap-style')).toBe('balance');
    expect(await getStyle(byId(page, 'bp-pretty'), 'text-wrap-style')).toBe('pretty');
  });
});

test.describe('Flex items in a Row', () => {
  test('flex1 grows a Text and a Divider, noShrink keeps a Text whole', async ({ page }) => {
    expect(await getStyle(byId(page, 'bp-text-flex1'), 'flex-grow')).toBe('1');
    expect(await getStyle(byId(page, 'bp-divider-flex1'), 'flex-grow')).toBe('1');
    expect(await getStyle(byId(page, 'bp-text-noshrink'), 'flex-shrink')).toBe('0');
    // the two flex1 items share the room left after the fixed text and the gaps
    const divider = (await byId(page, 'bp-divider-flex1').boundingBox())!;
    const text = (await byId(page, 'bp-text-flex1').boundingBox())!;
    expect(Math.abs(divider.width - text.width)).toBeLessThan(2);
  });

  test('a truncate minW0 Code ends in an ellipsis inside its Row', async ({ page }) => {
    const code = byId(page, 'bp-code');
    expect(await getStyle(code, 'text-overflow')).toBe('ellipsis');
    expect(await getStyle(code, 'min-width')).toBe('0px');
    const row = (await byId(page, 'bp-code-row').boundingBox())!;
    const box = (await code.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(row.x + row.width + 0.5);
    expect(await code.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  });
});

test.describe('Self alignment of an Input with a section', () => {
  test('alignSelfCenter centres the wrapper in a stretching Row', async ({ page }) => {
    const input = byId(page, 'bp-input');
    const wrapper = input.locator('xpath=..');
    expect(await wrapper.getAttribute('class')).toContain('vane-input-wrapper');
    expect(await getStyle(wrapper, 'align-self')).toBe('center');
    const row = (await byId(page, 'bp-input-row').boundingBox())!;
    const box = (await wrapper.boundingBox())!;
    expect(box.height).toBeLessThan(row.height);
    expect(Math.abs(box.y + box.height / 2 - (row.y + row.height / 2))).toBeLessThan(1);
  });
});

test.describe('Clickable Col and a hidden Radio', () => {
  test('cursorPointer sets the pointer cursor on a Col', async ({ page }) => {
    expect(await getStyle(byId(page, 'bp-col-cursor'), 'cursor')).toBe('pointer');
  });

  test('srOnly hides the Radio, which stays in the tab order and checks from its label', async ({ page }) => {
    const radio = byId(page, 'bp-radio');
    const wrapper = radio.locator('xpath=..');
    expect(await getStyle(wrapper, 'position')).toBe('absolute');
    expect((await wrapper.boundingBox())!.width).toBeLessThanOrEqual(1);
    await radio.focus();
    await expect(radio).toBeFocused();
    await byId(page, 'bp-col-cursor').click();
    await expect(radio).toBeChecked();
  });
});
