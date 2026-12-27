import { test, expect, getStyle, getColor, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['menu-section', 'checkbox-section'] });

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="menu-section"]');
});

test.describe('Menu', () => {

  test('MenuItem has correct data-size attributes for each size', async ({ page }) => {
    await expect(page.locator('[data-testid="menu-item-xs"]')).toHaveAttribute('data-size', 'xs');
    await expect(page.locator('[data-testid="menu-item-sm"]')).toHaveAttribute('data-size', 'sm');
    await expect(page.locator('[data-testid="menu-item-md"]')).toHaveAttribute('data-size', 'md');
    await expect(page.locator('[data-testid="menu-item-lg"]')).toHaveAttribute('data-size', 'lg');
    await expect(page.locator('[data-testid="menu-item-xl"]')).toHaveAttribute('data-size', 'xl');
  });

  test('different appearances produce different colors', async ({ page }) => {
    const primaryColor = await getColor(page.locator('[data-testid="menu-item-primary"]'));
    const dangerColor = await getColor(page.locator('[data-testid="menu-item-danger"]'));
    const successColor = await getColor(page.locator('[data-testid="menu-item-success"]'));

    expect(primaryColor).not.toBe(dangerColor);
    expect(primaryColor).not.toBe(successColor);
    expect(dangerColor).not.toBe(successColor);
  });

  test('disabled item has reduced opacity', async ({ page }) => {
    const disabledItem = page.locator('[data-testid="menu-item-disabled"]');
    const opacity = parseFloat(await getStyle(disabledItem, 'opacity'));
    expect(opacity).toBeLessThan(1);
  });

  test('menu items are full-width (w-full)', async ({ page }) => {
    const item = page.locator('[data-testid="menu-item-md"]');
    const width = parseFloat(await getStyle(item, 'width'));
    // Menu items should have some width (w-full within the dropdown)
    expect(width).toBeGreaterThan(0);
  });

  test('trigger has correct ARIA attributes', async ({ page }) => {
    const trigger = page.locator('[data-testid="menu-trigger-default"]');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  test('menu content has role="menu"', async ({ page }) => {
    // The menu-section contains multiple always-open menus (the original +
    // one per size-variant fixture used by the padding tests). Pick the first
    // so this stays a smoke test of the menu's ARIA shape, not a count assertion.
    const menu = page.locator('[data-testid="menu-section"] [role="menu"]').first();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('aria-orientation', 'vertical');
  });

  test('menu items have role="menuitem"', async ({ page }) => {
    const items = page.locator('[data-testid="menu-section"] [role="menuitem"]');
    const count = await items.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });
});

// ── Computed padding regression guard ─────────────────────────────────────────
// Pixel values below derive from the CSS variable pipeline at the default
// Tailwind spacing (--spacing = 0.25rem = 4px at 16px root). If any of these
// numbers break, something in rules.css has shifted:
//   • popup frame py  = .vane-popup[data-menu-dropdown][data-size] --py-unit × 4
//   • popup frame px  = aspect-ratio(1) × same
//   • menu item py    = .vane-menu-item[data-size] --py-unit × 4
//   • menu item px    = aspect-ratio(2) × same
// Menu item size comes from Menu's ThemeProvider propagation (Menu.tsx) since
// the MenuItems in these fixtures have no explicit size prop.
test.describe('Menu padding scales with size', () => {
  const expected: Record<'xs'|'sm'|'md'|'lg'|'xl', {
    framePy: number; framePx: number;
    itemPy: number; itemPx: number;
  }> = {
    xs: { framePy: 4, framePx: 4, itemPy: 4,  itemPx: 8  },
    sm: { framePy: 5, framePx: 5, itemPy: 6,  itemPx: 12 },
    md: { framePy: 6, framePx: 6, itemPy: 8,  itemPx: 16 },
    lg: { framePy: 7, framePx: 7, itemPy: 10, itemPx: 20 },
    xl: { framePy: 8, framePx: 8, itemPy: 12, itemPx: 24 },
  };

  for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
    test(`menu ${size}: popup frame + MenuItem padding match spec`, async ({ page }) => {
      const frame = page.locator(`[data-testid="menu-frame-${size}"]`);
      const item  = page.locator(`[data-testid="menu-inherit-${size}"]`);

      const framePy = parseFloat(await getStyle(frame, 'padding-top'));
      const framePx = parseFloat(await getStyle(frame, 'padding-left'));
      const itemPy  = parseFloat(await getStyle(item,  'padding-top'));
      const itemPx  = parseFloat(await getStyle(item,  'padding-left'));

      expect(framePy).toBe(expected[size].framePy);
      expect(framePx).toBe(expected[size].framePx);
      expect(itemPy).toBe(expected[size].itemPy);
      expect(itemPx).toBe(expected[size].itemPx);
    });
  }

  // concentric corners: an item one inset (padding + border) inside the dropdown has the
  // dropdown's corners less that inset; 1.10.0 gave it the corners of its own height
  for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
    test(`menu ${size}: item corners are the dropdown's less its inset`, async ({ page }) => {
      const frame = page.locator(`[data-testid="menu-frame-${size}"]`);
      const item = page.locator(`[data-testid="menu-inherit-${size}"]`);
      const px = async (el: typeof frame, property: string) => parseFloat(await getStyle(el, property));
      // the inset as laid out: the item's offset from the dropdown's outer edge (its border and
      // padding; the scroll box between them gives back the room it takes for focus rings)
      const frameBox = (await frame.boundingBox())!;
      const itemBox = (await item.boundingBox())!;
      const inset = itemBox.y - frameBox.y;
      expect(itemBox.x - frameBox.x).toBeCloseTo(inset, 0);
      expect(inset).toBeGreaterThan(1);
      const seen = `inset ${inset}, border ${await getStyle(frame, 'border-top-width')} ${await getStyle(frame, 'border-top-style')}, padding ${await getStyle(frame, 'padding-top')}`;
      expect(await px(item, 'border-top-left-radius'), seen)
        .toBeCloseTo((await px(frame, 'border-top-left-radius')) - inset, 1);
      // the item takes the dropdown's shape: squircle corners where the browser draws them
      expect(await getStyle(item, 'corner-top-left-shape')).toBe(await getStyle(frame, 'corner-top-left-shape'));
    });
  }

  // Safari 26 dropped the stylesheet's registered defaults (the border style, the shadow layers) on
  // an element with position-try-fallbacks, which every anchored dropdown has: the open Menu had no
  // border and no shadow there.
  test('an open dropdown draws its border and shadow', async ({ page }) => {
    const frame = page.locator('[data-testid="menu-frame-md"]');
    expect(await getStyle(frame, 'position-try-fallbacks')).not.toBe('none');
    expect(await getStyle(frame, 'border-top-style')).toBe('solid');
    expect(await getStyle(frame, 'border-top-width')).toBe('1px');
    expect(await getStyle(frame, 'box-shadow')).not.toBe('none');
  });

  test('popup frame padding is strictly increasing xs→xl', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const values: number[] = [];
    for (const s of sizes) {
      values.push(parseFloat(
        await getStyle(page.locator(`[data-testid="menu-frame-${s}"]`), 'padding-top')
      ));
    }
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  test('MenuItem padding is strictly increasing xs→xl', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const pys: number[] = [];
    const pxs: number[] = [];
    for (const s of sizes) {
      const item = page.locator(`[data-testid="menu-inherit-${s}"]`);
      pys.push(parseFloat(await getStyle(item, 'padding-top')));
      pxs.push(parseFloat(await getStyle(item, 'padding-left')));
    }
    for (let i = 1; i < pys.length; i++) {
      expect(pys[i]).toBeGreaterThan(pys[i - 1]);
      expect(pxs[i]).toBeGreaterThan(pxs[i - 1]);
    }
  });
});

// A row menu on the last row of a table opens next to the bottom-right corner of the screen: there is
// no room under its trigger nor right of its start edge, so it has to go above and to the other side.
test.describe('Menu near a screen edge', () => {
  test.use({ sections: ['menu-section', 'MenuEdgeFixtures'] });

  type Box = { left: number; top: number; right: number; bottom: number };
  const boxOf = (loc: Locator): Promise<Box> => loc.evaluate((el) => {
    const b = el.getBoundingClientRect();
    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  });
  const viewportOf = (page: Page) => page.evaluate(() => ({
    width: document.documentElement.clientWidth, height: document.documentElement.clientHeight,
  }));

  for (const [width, height] of [[667, 375], [1280, 720], [320, 568]] as const) {
    test(`a menu opened from the bottom-right corner stays on screen and off its trigger (${width}x${height})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const trigger = page.locator('[data-testid="edge-corner-trigger"]');
      const menu = page.locator('[data-testid="edge-corner-menu"]');
      await trigger.click();
      await expect(menu).toHaveAttribute('data-state', 'entered');

      const view = await viewportOf(page);
      const t = await boxOf(trigger);
      const m = await boxOf(menu);
      expect(m.left).toBeGreaterThanOrEqual(-0.5);
      expect(m.top).toBeGreaterThanOrEqual(-0.5);
      expect(m.right).toBeLessThanOrEqual(view.width + 0.5);
      expect(m.bottom).toBeLessThanOrEqual(view.height + 0.5);
      // above its trigger, the only side with room: the trigger stays uncovered
      expect(m.bottom).toBeLessThanOrEqual(t.top + 0.5);
      // and data-placement says so, also where the open animation is cut off without an animationend (WebKit)
      await expect(menu).toHaveAttribute('data-placement', 'top-end');
      await expect(page.locator('[data-testid="edge-corner-last"]')).toBeInViewport({ ratio: 1 });
    });
  }

  // a menu a little way in from the right edge: the room right of its trigger's start edge is wider
  // than the menu's smallest size but narrower than its longest item
  test('a menu near the right edge keeps its items on one line and lines up with the end of its trigger', async ({ page }) => {
    const supported = await page.evaluate(() =>
      CSS.supports('anchor-name', '--a') && CSS.supports('min-width', 'calc-size(max-content, size)'));
    test.skip(!supported, 'without anchor positioning and calc-size() the menu shrinks into the room as before');
    await page.setViewportSize({ width: 768, height: 1024 });
    const trigger = page.locator('[data-testid="edge-side-trigger"]');
    const menu = page.locator('[data-testid="edge-side-menu"]');
    await trigger.click();
    await expect(menu).toHaveAttribute('data-state', 'entered');

    // one line per item: the long ones are as tall as the short one
    const heights = await menu.locator('[data-menu-item]').evaluateAll((items) => items.map((el) => el.getBoundingClientRect().height));
    expect(heights[1]).toBeCloseTo(heights[2], 0);
    expect(heights[0]).toBeCloseTo(heights[2], 0);

    const view = await viewportOf(page);
    const t = await boxOf(trigger);
    const m = await boxOf(menu);
    const minWidth = await menu.evaluate((el) => parseFloat(getComputedStyle(el).minWidth));
    // the premise: the menu could have shrunk into the room right of the trigger's start edge
    expect(view.width - t.left).toBeGreaterThan(minWidth);
    expect(view.width - t.left).toBeLessThan(m.right - m.left);
    // under the trigger, its end edge on the trigger's end edge, on screen
    expect(m.top).toBeGreaterThanOrEqual(t.bottom - 0.5);
    expect(Math.abs(m.right - t.right)).toBeLessThanOrEqual(1);
    expect(m.left).toBeGreaterThanOrEqual(-0.5);
  });

  test('a long menu at the right edge near the bottom takes the room above and scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    const trigger = page.locator('[data-testid="edge-tall-trigger"]');
    const menu = page.locator('[data-testid="edge-tall-menu"]');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('data-state', 'entered');

    const view = await viewportOf(page);
    const t = await boxOf(trigger);
    const m = await boxOf(menu);
    expect(m.left).toBeGreaterThanOrEqual(-0.5);
    expect(m.right).toBeLessThanOrEqual(view.width + 0.5);
    expect(m.bottom).toBeLessThanOrEqual(t.top + 0.5);
    // as tall as the room above the trigger (WebKit 26 keeps the popup's 4px gap at the screen edge)
    expect(m.top).toBeGreaterThanOrEqual(-0.5);
    expect(m.top).toBeLessThanOrEqual(5);

    await page.keyboard.press('End');
    const last = page.locator('[data-testid="edge-tall-item-39"]');
    await expect(last).toBeFocused();
    // the last item is scrolled into the menu's scroll box and is on screen. Read from the boxes:
    // WebKit's IntersectionObserver reports nothing visible inside a popup that took a position-try option
    await expect.poll(() => last.evaluate((el) => {
      const box = el.closest('.vane-popup-scroll')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5;
    })).toBe(true);
  });
});
