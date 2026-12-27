import { test, expect, getStyle, isVisibleColor } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['overlay-visual-section', 'tier2-section'] });

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  // Overlays cover the viewport, so wait for DOM attachment, not visibility
  await page.waitForSelector('[data-testid="overlay-default"]', { state: 'attached' });
});

test.describe('Overlay: positioning and layout', () => {
  test('has fixed positioning', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const position = await getStyle(overlay, 'position');
    expect(position).toBe('fixed');
  });

  test('covers full viewport with inset: 0', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const top = await getStyle(overlay, 'top');
    const right = await getStyle(overlay, 'right');
    const bottom = await getStyle(overlay, 'bottom');
    const left = await getStyle(overlay, 'left');
    expect(top).toBe('0px');
    expect(right).toBe('0px');
    expect(bottom).toBe('0px');
    expect(left).toBe('0px');
  });

  test('uses flexbox layout', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const display = await getStyle(overlay, 'display');
    expect(display).toBe('flex');
  });

  test('centers content by default', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const alignItems = await getStyle(overlay, 'align-items');
    const justifyContent = await getStyle(overlay, 'justify-content');
    expect(alignItems).toBe('center');
    expect(justifyContent).toBe('center');
  });
});

test.describe('Overlay: backdrop appearance', () => {
  test('has background class for semi-transparent backdrop', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    // The overlay should have the bg-(--overlay-bg) class OR a computed semi-transparent bg
    // (Tailwind consumer mode may not generate the utility, but prebuilt CSS does)
    const hasClass = await overlay.evaluate(el => el.classList.contains('bg-(--overlay-bg)'));
    const bgColor = await getStyle(overlay, 'background-color');
    const hasBg = isVisibleColor(bgColor);
    expect(hasClass || hasBg).toBe(true);
  });

  test('backdrop is semi-transparent when resolved (prebuilt CSS)', async ({ page, testPage }) => {
    // This test validates the actual computed value — only reliable with prebuilt CSS
    if (testPage.includes('tailwind')) return;
    const overlay = page.locator('[data-testid="overlay-default"]');
    const bgColor = await getStyle(overlay, 'background-color');
    expect(isVisibleColor(bgColor)).toBe(true);
    // Should contain alpha < 1
    const isTranslucent = bgColor.includes('/')
      || (bgColor.match(/rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)/) !== null
          && parseFloat(bgColor.match(/rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)/)![1]) < 1);
    expect(isTranslucent).toBe(true);
  });
});

test.describe('Overlay: blur effect', () => {
  test('blur overlay has backdrop-blur class', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-blur"]');
    const hasClass = await overlay.evaluate(
      el => Array.from(el.classList).some(c => c.includes('backdrop-blur'))
    );
    expect(hasClass).toBe(true);
  });

  test('blur computed value resolves (prebuilt CSS)', async ({ page, testPage }) => {
    if (testPage.includes('tailwind')) return;
    const overlay = page.locator('[data-testid="overlay-blur"]');
    const backdropFilter = await getStyle(overlay, 'backdrop-filter');
    expect(backdropFilter).toContain('blur(');
  });

  test('default overlay has no backdrop blur', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const hasBlurClass = await overlay.evaluate(
      el => Array.from(el.classList).some(c => c.includes('backdrop-blur'))
    );
    expect(hasBlurClass).toBe(false);
  });
});

test.describe('Overlay: z-index', () => {
  test('has z-index greater than 0', async ({ page }) => {
    const overlay = page.locator('[data-testid="overlay-default"]');
    const zIndex = await getStyle(overlay, 'z-index');
    expect(parseInt(zIndex, 10)).toBeGreaterThan(0);
  });
});

test.describe('Overlay: custom alignment', () => {
  test('itemsStart + justifyStart aligns content to top-left', async ({ page }) => {
    // read where the content is drawn, not how the engine names the alignment: Chromium 158 gives
    // `align-items: flex-start` back as "flow-start", older releases as "flex-start"
    const placed = await page.locator('[data-testid="overlay-aligned"]').evaluate((overlay) => {
      const content = overlay.querySelector<HTMLElement>('[data-testid="overlay-aligned-content"]')!;
      const s = getComputedStyle(overlay);
      const o = overlay.getBoundingClientRect();
      const c = content.getBoundingClientRect();
      // the overlay's content box: inside its border and padding
      const box = {
        left: o.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft),
        top: o.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop),
        right: o.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight),
        bottom: o.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom),
      };
      const round = (n: number) => Math.round(n * 10) / 10 + 0; // + 0 turns -0 into 0
      return {
        // in the top-left corner of the overlay
        fromLeft: round(c.left - box.left),
        fromTop: round(c.top - box.top),
        // at its own size, not stretched along either side nor centred
        fillsWidth: c.width >= box.right - box.left - 1,
        fillsHeight: c.height >= box.bottom - box.top - 1,
      };
    });
    expect(placed).toEqual({ fromLeft: 0, fromTop: 0, fillsWidth: false, fillsHeight: false });
  });
});

test.describe('Overlay: content rendering', () => {
  test('renders child content inside overlay', async ({ page }) => {
    const content = page.locator('[data-testid="overlay-default-content"]');
    await expect(content).toBeVisible();
    await expect(content).toHaveText('Content');
  });

  test('blur overlay renders child content', async ({ page }) => {
    const content = page.locator('[data-testid="overlay-blur-content"]');
    await expect(content).toBeVisible();
    await expect(content).toHaveText('Blurred');
  });
});
