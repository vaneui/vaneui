import { test, expect, getBg, getStyle, getBorderTopColor, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['LayoutAdditionsFixtures'] });

// Divided grid, strong border, NavLink indicator and selection, shadow size, layout pointer-events.

/** Resolve a CSS expression to a computed color inside `el`, so var() refs resolve in its scope */
async function colorIn(el: Locator, css: string): Promise<string> {
  return el.evaluate((node, value) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    node.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, css);
}

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="layout-additions-section"]');
});

test.describe('Divided grid', () => {
  test('cells sit 1px apart and their outlines paint the divider color into the gap', async ({ page }) => {
    const grid = byId(page, 'grid-divided');
    const cell = byId(page, 'grid-divided-cell');
    expect(await getStyle(grid, 'column-gap')).toBe('1px');
    expect(await getStyle(grid, 'row-gap')).toBe('1px');
    expect(await getStyle(cell, 'outline-style')).toBe('solid');
    expect(await getStyle(cell, 'outline-width')).toBe('1px');
    expect(await getStyle(cell, 'outline-color')).toBe(await colorIn(grid, 'var(--divider-color)'));
  });
});

test.describe('Strong border', () => {
  test('the border takes the appearance strong color, not the soft border color', async ({ page }) => {
    const soft = byId(page, 'card-soft-border');
    const strong = byId(page, 'card-strong-border');
    expect(await getBorderTopColor(strong)).toBe(await colorIn(strong, 'var(--focus-color)'));
    expect(await getBorderTopColor(strong)).not.toBe(await getBorderTopColor(soft));
  });

  test('a filled card, whose border is otherwise transparent, shows the strong color', async ({ page }) => {
    const filled = byId(page, 'card-strong-border-filled');
    expect(await getBorderTopColor(filled)).toBe(await colorIn(filled, 'var(--focus-color)'));
    expect(await getBorderTopColor(filled)).not.toBe('rgba(0, 0, 0, 0)');
  });
});

test.describe('NavLink indicator', () => {
  test('indicatorStart draws a 1px divider rail, 2px accent when active', async ({ page }) => {
    const rail = byId(page, 'nav-rail');
    const active = byId(page, 'nav-rail-active');
    const accent = await colorIn(active, 'var(--color-focus-accent)');
    expect(await getStyle(rail, 'box-shadow')).toContain(`${await colorIn(rail, 'var(--divider-color)')} 1px 0px 0px 0px inset`);
    expect(await getStyle(active, 'box-shadow')).toContain(`${accent} 2px 0px 0px 0px inset`);
  });

  test('indicatorStart flips to the right edge in RTL', async ({ page }) => {
    const rtl = byId(page, 'nav-rail-rtl');
    const accent = await colorIn(rtl, 'var(--color-focus-accent)');
    expect(await getStyle(rtl, 'box-shadow')).toContain(`${accent} -2px 0px 0px 0px inset`);
  });

  test('indicatorBottom draws a bottom bar only while active', async ({ page }) => {
    const tab = byId(page, 'nav-tab');
    const active = byId(page, 'nav-tab-active');
    const accent = await colorIn(active, 'var(--color-focus-accent)');
    expect(await getStyle(tab, 'box-shadow')).not.toContain(accent);
    const shadow = await getStyle(active, 'box-shadow');
    expect(shadow).toContain(`${accent} 0px -1px 0px 0px inset`);
    expect(shadow).toContain(`${accent} 0px 1px 0px 0px`);
  });

  test('the indicator does not change the link size', async ({ page }) => {
    const plain = await byId(page, 'nav-tab').boundingBox();
    const active = await byId(page, 'nav-tab-active').boundingBox();
    expect(active?.height).toBe(plain?.height);
  });
});

// An edge shadow follows the border radius, so on a rounded item it bent into a crescent. Every
// shape but sharp draws the mark as a straight bar inside the item (a background image) instead.
test.describe('NavLink indicator bar on rounded items', () => {
  /** The bar's position along the inline axis, read in a way that does not depend on the engine's
   *  serialization ("left 4px" or "4px"; "right 4px" or "calc(100% - 4px)") */
  async function barSide(locator: Locator): Promise<'left' | 'right'> {
    const x = (await getStyle(locator, 'background-position-x')).trim();
    if (/^(left )?4px$/.test(x)) return 'left';
    if (/^right 4px$|^calc\(100% - 4px\)$/.test(x)) return 'right';
    throw new Error(`unexpected background-position-x "${x}"`);
  }

  test('an active rounded item draws a straight accent bar inside it, with no edge shadow', async ({ page }) => {
    const active = byId(page, 'nav-bar-start-active');
    const accent = await colorIn(active, 'var(--vane-accent-mark)');
    expect(await getStyle(active, 'background-image')).toContain(accent);
    expect(await getStyle(active, 'background-size')).toBe('3px 50%');
    expect(await barSide(active)).toBe('left');
    expect(await getStyle(active, 'background-position-y')).toMatch(/^(top )?50%$/);
    expect(await getStyle(active, 'box-shadow')).toBe('none');
  });

  test('an inactive rounded item draws no rail and no bar', async ({ page }) => {
    const plain = byId(page, 'nav-bar-start');
    expect(await getStyle(plain, 'background-image')).toBe('none');
    expect(await getStyle(plain, 'box-shadow')).toBe('none');
  });

  test('a pill item and a selected squircle option draw the bar too', async ({ page }) => {
    for (const id of ['nav-bar-start-pill', 'nav-bar-start-selected']) {
      const link = byId(page, id);
      expect(await getStyle(link, 'background-image'), id).toContain(await colorIn(link, 'var(--vane-accent-mark)'));
      expect(await getStyle(link, 'box-shadow'), id).toBe('none');
    }
  });

  test('the bar sits at the right edge in RTL text', async ({ page }) => {
    expect(await barSide(byId(page, 'nav-bar-start-rtl'))).toBe('right');
  });

  test('a rounded tab draws a 2px bar under its label, only while active', async ({ page }) => {
    const tab = byId(page, 'nav-bar-bottom');
    const active = byId(page, 'nav-bar-bottom-active');
    expect(await getStyle(tab, 'background-image')).toBe('none');
    expect(await getStyle(active, 'background-image')).toContain(await colorIn(active, 'var(--vane-accent-mark)'));
    expect(await getStyle(active, 'box-shadow')).toBe('none');
    // as wide as the label box: the link's width minus its inline padding
    const [width, padStart, padEnd] = await active.evaluate(el => {
      const cs = getComputedStyle(el);
      return [el.getBoundingClientRect().width, parseFloat(cs.paddingInlineStart), parseFloat(cs.paddingInlineEnd)];
    });
    // "calc(100% - 24px) 2px" or "164px 2px": the height is the last token
    const [, barWidth, barHeight] = (await getStyle(active, 'background-size')).match(/^(.*) (\S+)$/)!;
    expect(barHeight).toBe('2px');
    // centered, 2px above the bottom edge ("50%"; "bottom 2px" or "calc(100% - 2px)")
    expect(await getStyle(active, 'background-position-x')).toMatch(/^(left )?50%$/);
    expect(await getStyle(active, 'background-position-y')).toMatch(/^bottom 2px$|^calc\(100% - 2px\)$/);
    // background-size may stay a calc() or resolve to px; resolve it against the link's width
    const resolved = await active.evaluate((el, size) => {
      const probe = document.createElement('div');
      probe.style.width = size;
      probe.style.position = 'absolute';
      el.appendChild(probe);
      const w = probe.getBoundingClientRect().width;
      probe.remove();
      return w;
    }, barWidth.replace('100%', `${width}px`));
    expect(Math.abs(resolved - (width - padStart - padEnd))).toBeLessThanOrEqual(1);
  });

  test('a glide pill leaves the bar of the current link in place', async ({ page }) => {
    const current = byId(page, 'nav-bar-glide-two');
    expect(await getStyle(current, 'background-image')).toContain(await colorIn(current, 'var(--vane-accent-mark)'));
  });

  test('the bar does not change the link size', async ({ page }) => {
    const plain = await byId(page, 'nav-bar-start').boundingBox();
    const active = await byId(page, 'nav-bar-start-active').boundingBox();
    expect(active?.height).toBe(plain?.height);
  });
});

test.describe('Selected NavLink tab', () => {
  test('indicatorBottom draws the accent bar for aria-selected="true", not for an unselected tab', async ({ page }) => {
    const selected = byId(page, 'nav-tab-selected');
    const accent = await colorIn(selected, 'var(--color-focus-accent)');
    const shadow = await getStyle(selected, 'box-shadow');
    expect(shadow).toContain(`${accent} 0px -1px 0px 0px inset`);
    expect(shadow).toContain(`${accent} 0px 1px 0px 0px`);
    expect(await getStyle(byId(page, 'nav-tab-unselected'), 'box-shadow')).not.toContain(accent);
  });
});

test.describe('Sticky', () => {
  test('sticky sticks at the top edge without a top utility', async ({ page }) => {
    expect(await getStyle(byId(page, 'row-sticky'), 'position')).toBe('sticky');
    expect(await getStyle(byId(page, 'row-sticky'), 'top')).toBe('0px');
  });

  test('--sticky-top moves the sticking edge, e.g. below a fixed header', async ({ page }) => {
    expect(await getStyle(byId(page, 'row-sticky-offset'), 'top')).toBe('12px');
  });

  test('a bottom-* class keeps the element bottom-sticky, with no top', async ({ page }) => {
    expect(await getStyle(byId(page, 'row-sticky-bottom'), 'top')).toBe('auto');
  });

  test('a sticky Row stays in view when its scroller scrolls', async ({ page }) => {
    const scroller = byId(page, 'sticky-scroller');
    const row = byId(page, 'row-sticky');
    await scroller.evaluate((el) => { el.scrollTop = 120; });
    const scrollerTop = await scroller.evaluate((el) => el.getBoundingClientRect().top);
    const rowTop = await row.evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(rowTop - scrollerTop)).toBeLessThanOrEqual(1);
  });
});

test.describe('Selected NavLink option', () => {
  test('aria-selected="true" takes the hover fill; an unselected option does not', async ({ page }) => {
    const selected = byId(page, 'nav-option-selected');
    const option = byId(page, 'nav-option');
    expect(await getBg(selected)).toBe(await colorIn(selected, 'var(--bg-hover-color)'));
    expect(await getBg(option)).not.toBe(await getBg(selected));
  });

  test('a selected option with indicatorStart shows the accent mark', async ({ page }) => {
    const rail = byId(page, 'nav-option-rail');
    const accent = await colorIn(rail, 'var(--color-focus-accent)');
    expect(await getStyle(rail, 'box-shadow')).toContain(`${accent} 2px 0px 0px 0px inset`);
  });
});

test.describe('Shadow size', () => {
  test('shadowXs on a large Card matches an xs Card shadow', async ({ page }) => {
    expect(await getStyle(byId(page, 'card-lg-shadow-xs'), 'box-shadow'))
      .toBe(await getStyle(byId(page, 'card-xs-shadow'), 'box-shadow'));
  });

  test('shadowXl on a default Card matches an xl Card shadow', async ({ page }) => {
    const xl = await getStyle(byId(page, 'card-xl-shadow'), 'box-shadow');
    expect(xl).not.toBe('none');
    expect(await getStyle(byId(page, 'card-shadow-xl'), 'box-shadow')).toBe(xl);
  });

  test('shadowLg on a Button keeps the UI ramp', async ({ page }) => {
    expect(await getStyle(byId(page, 'button-shadow-lg'), 'box-shadow'))
      .toBe(await getStyle(byId(page, 'button-lg-shadow'), 'box-shadow'));
  });
});

test.describe('Layout pointer events, whitespace and Img noShrink', () => {
  test('Row takes pointer-events and white-space', async ({ page }) => {
    const row = byId(page, 'row-pe-nowrap');
    expect(await getStyle(row, 'pointer-events')).toBe('none');
    expect(await getStyle(row, 'white-space')).toBe('nowrap');
  });

  test('a noShrink Img gets flex-shrink 0 and keeps its width in a narrow row', async ({ page }) => {
    expect(await getStyle(byId(page, 'img-no-shrink'), 'flex-shrink')).toBe('0');
    expect(await getStyle(byId(page, 'img-shrinks'), 'flex-shrink')).toBe('1');
    expect((await byId(page, 'img-no-shrink').boundingBox())?.width).toBe(48);
  });
});

test.describe('Responsive width and show', () => {
  test('mobileWFull fills the row on mobile and keeps the fit width above', async ({ page }) => {
    const col = byId(page, 'col-mobile-wfull');
    const button = byId(page, 'button-mobile-wfull');
    await page.setViewportSize({ width: 600, height: 700 });
    expect((await button.boundingBox())!.width).toBeCloseTo((await col.boundingBox())!.width, 0);
    await page.setViewportSize({ width: 1300, height: 800 });
    expect((await button.boundingBox())!.width).toBeLessThan((await col.boundingBox())!.width / 2);
  });

  test('tabletShow shows only below 1024px, and mobileHide tabletShow only between 768 and 1024px', async ({ page }) => {
    const button = byId(page, 'button-tablet-show');
    const band = byId(page, 'row-tablet-band');
    await page.setViewportSize({ width: 600, height: 700 });
    await expect(button).toBeVisible();
    await expect(band).toBeHidden();
    await page.setViewportSize({ width: 900, height: 700 });
    await expect(button).toBeVisible();
    await expect(band).toBeVisible();
    await page.setViewportSize({ width: 1300, height: 800 });
    await expect(button).toBeHidden();
    await expect(band).toBeHidden();
  });
});

test.describe('Padded Divider', () => {
  test('a padded line stays inside its parent and is inset by the padding on both ends', async ({ page }) => {
    for (const [divider, parent, side, size] of [
      ['divider-padded', 'col-divider-padded', 'padding-left', 'width'],
      ['divider-padded-vertical', 'row-divider-padded', 'padding-top', 'height'],
    ] as const) {
      const box = (await byId(page, divider).boundingBox())!;
      const outer = (await byId(page, parent).boundingBox())!;
      const padding = parseFloat(await getStyle(byId(page, divider), side));
      const line = parseFloat(await getStyle(byId(page, divider), size));
      expect(padding).toBeGreaterThan(0);
      expect(box[size]).toBeCloseTo(outer[size], 1);
      expect(line).toBeCloseTo(outer[size] - 2 * padding, 1);
    }
  });
});
