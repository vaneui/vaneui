import { test, expect, getStyle, getColor } from './base';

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


test.describe('zzprobe', () => {
  test.use({ sections: ['menu-section', 'card-gap-padding'] });
  test('probe menu dropdown border', async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="menu-frame-md"]');
  const out = await page.evaluate(() => {
    const f = document.querySelector('[data-testid="menu-frame-md"]') as HTMLElement;
    const cs = (el: Element) => { const c = getComputedStyle(el); return { bs: c.borderTopStyle, bw: c.borderTopWidth, tw: c.getPropertyValue('--tw-border-style'), bwv: c.getPropertyValue('--bw'), anim: c.animationName }; };
    const res: Record<string, unknown> = {};
    res.ua = navigator.userAgent;
    res.frame = cs(f);
    res.popover = f.getAttribute('popover');
    res.open = (() => { try { return f.matches(':popover-open'); } catch (e) { return String(e); } })();
    res.cls = f.className;
    const card = document.querySelector('.vane-card');
    res.card = card ? cs(card) : null;
    const clone = document.createElement('div');
    clone.className = f.className;
    clone.setAttribute('data-size', 'md');
    document.body.appendChild(clone);
    res.cloneNoPopover = cs(clone);
    const c2 = document.createElement('div');
    c2.className = f.className;
    c2.setAttribute('data-size', 'md');
    c2.setAttribute('popover', 'manual');
    c2.setAttribute('data-vane-top-layer', '');
    document.body.appendChild(c2);
    res.clonePopoverClosed = cs(c2);
    try { c2.showPopover(); res.clonePopoverOpen = cs(c2); } catch (e) { res.clonePopoverOpen = String(e); }
    const c3 = document.createElement('div');
    c3.className = 'border-[length:var(--bw)]';
    c3.setAttribute('popover', 'manual');
    document.body.appendChild(c3);
    try { c3.showPopover(); res.plainPopoverOpen = cs(c3); } catch (e) { res.plainPopoverOpen = String(e); }
    const rules: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      let list: CSSRuleList | undefined; try { list = sheet.cssRules; } catch { continue; }
      const walk = (l: CSSRuleList) => { for (const r of Array.from(l)) { if ((r as CSSGroupingRule).cssRules) walk((r as CSSGroupingRule).cssRules); const st = (r as CSSStyleRule).style; if (st && /border-style|border:|--tw-border-style/.test(st.cssText) && (r as CSSStyleRule).selectorText && f.matches((r as CSSStyleRule).selectorText.replace(/::?(before|after|backdrop|file-selector-button|placeholder|marker|selection|picker\(select\)|picker-icon|checkmark|details-content|-webkit-[a-z-]+)/g, '') || '*')) rules.push(((r as CSSStyleRule).selectorText + ' {' + st.cssText + '}').slice(0, 200)); } };
      walk(list);
    }
    res.matchingBorderRules = rules;
    return res;
  });
  expect(JSON.stringify(out, null, 1)).toBe('');
});
});
