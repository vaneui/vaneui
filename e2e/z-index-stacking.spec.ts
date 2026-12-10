import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'no-global-reset', 'inherit-success-filled', 'ZIndexFixtures', 'ModalBehaviorFixtures',
  ],
});

// ── Helpers (single-spec — z-index machinery only used here) ─────────────────

/** Get computed z-index as a number */
async function getZIndex(locator: Locator): Promise<number> {
  const value = await getStyle(locator, 'z-index');
  return parseInt(value, 10);
}

/** Get the value of a CSS custom property set via inline style */
async function getCSSVar(locator: Locator, varName: string): Promise<string> {
  return locator.evaluate(
    (el, name) => (el as HTMLElement).style.getPropertyValue(name),
    varName,
  );
}

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="z-index-section"]');
});

test.describe('Z-Index Stacking', () => {

  // ── Overlay ──

  test.describe('Standalone Overlay', () => {
    test('has computed z-index from CSS variable', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const zIndex = await getZIndex(overlay);
      // overlay base = 200, first in global stack → 201
      expect(zIndex).toBe(201);
    });

    test('has --z-index inline CSS variable set', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const varValue = await getCSSVar(overlay, '--z-index');
      expect(varValue).toBe('201');
    });

    test('uses z-(--z-index) class that resolves to z-index: var(--z-index)', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      // The class z-(--z-index) compiles to { z-index: var(--z-index) }
      // Combined with --z-index: 201, the computed z-index should be 201
      const computedZ = await getZIndex(overlay);
      const inlineVar = parseInt(await getCSSVar(overlay, '--z-index'), 10);
      expect(computedZ).toBe(inlineVar);
    });
  });

  // ── Modal ──

  test.describe('Modal Overlay', () => {
    test('has computed z-index from CSS variable', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-modal-overlay"]');
      const zIndex = await getZIndex(overlay);
      // modal base = 200, second in global stack → 202
      expect(zIndex).toBe(202);
    });

    test('has --z-index inline CSS variable set', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-modal-overlay"]');
      const varValue = await getCSSVar(overlay, '--z-index');
      expect(varValue).toBe('202');
    });

    test('modal content does NOT have z-index (only overlay does)', async ({ page }) => {
      const content = page.locator('[data-testid="z-modal-content"]');
      // Modal content sits inside the overlay — it does not get its own z-index
      const zIndex = await getStyle(content, 'z-index');
      expect(zIndex).toBe('auto');
    });
  });

  // ── Popup (standalone) ──

  test.describe('Standalone Popup', () => {
    test('has computed z-index in the popup tier (300+)', async ({ page }) => {
      const popup = page.locator('[data-testid="z-popup-standalone"]');
      const zIndex = await getZIndex(popup);
      // popup base = 300, contributes to global stack
      expect(zIndex).toBeGreaterThanOrEqual(301);
    });

    test('has --z-index inline CSS variable in popup tier', async ({ page }) => {
      const popup = page.locator('[data-testid="z-popup-standalone"]');
      const varValue = parseInt(await getCSSVar(popup, '--z-index'), 10);
      expect(varValue).toBeGreaterThanOrEqual(301);
    });

    test('computed z-index matches inline --z-index variable', async ({ page }) => {
      const popup = page.locator('[data-testid="z-popup-standalone"]');
      const computedZ = await getZIndex(popup);
      const inlineVar = parseInt(await getCSSVar(popup, '--z-index'), 10);
      expect(computedZ).toBe(inlineVar);
    });
  });

  // ── Popup nested (inside modal stacking context) ──

  test.describe('Nested Popup (inside modal)', () => {
    test('has computed z-index in the popup tier', async ({ page }) => {
      const popup = page.locator('[data-testid="z-popup-nested"]');
      const zIndex = await getZIndex(popup);
      expect(zIndex).toBeGreaterThanOrEqual(301);
    });

    test('has higher z-index than the modal overlay', async ({ page }) => {
      const modalOverlay = page.locator('[data-testid="z-modal-overlay"]');
      const popup = page.locator('[data-testid="z-popup-nested"]');

      const overlayZ = await getZIndex(modalOverlay);
      const popupZ = await getZIndex(popup);

      // Popup tier (300+) should be above modal tier (200+)
      expect(popupZ).toBeGreaterThan(overlayZ);
    });
  });

  // ── Cross-component ordering ──

  test.describe('Stacking order across components', () => {
    test('overlay (200+) < popup (300+)', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const popup = page.locator('[data-testid="z-popup-standalone"]');

      const overlayZ = await getZIndex(overlay);
      const popupZ = await getZIndex(popup);

      expect(popupZ).toBeGreaterThan(overlayZ);
    });

    test('modal overlay (200+) < popup (300+)', async ({ page }) => {
      const modalOverlay = page.locator('[data-testid="z-modal-overlay"]');
      const popup = page.locator('[data-testid="z-popup-standalone"]');

      const modalZ = await getZIndex(modalOverlay);
      const popupZ = await getZIndex(popup);

      expect(popupZ).toBeGreaterThan(modalZ);
    });

    test('overlay and modal overlay are in the same tier', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const modalOverlay = page.locator('[data-testid="z-modal-overlay"]');

      const overlayZ = await getZIndex(overlay);
      const modalZ = await getZIndex(modalOverlay);

      // Both in 200 tier — within 100 of each other
      expect(Math.abs(overlayZ - modalZ)).toBeLessThan(100);
      // Both above 200
      expect(overlayZ).toBeGreaterThanOrEqual(200);
      expect(modalZ).toBeGreaterThanOrEqual(200);
    });

    test('all popups are in the 300+ tier', async ({ page }) => {
      const standalone = page.locator('[data-testid="z-popup-standalone"]');
      const nested = page.locator('[data-testid="z-popup-nested"]');

      const standaloneZ = await getZIndex(standalone);
      const nestedZ = await getZIndex(nested);

      expect(standaloneZ).toBeGreaterThanOrEqual(300);
      expect(nestedZ).toBeGreaterThanOrEqual(300);
    });

    test('global stack counter produces unique z-indexes per instance', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const modalOverlay = page.locator('[data-testid="z-modal-overlay"]');
      const nested = page.locator('[data-testid="z-popup-nested"]');
      const standalone = page.locator('[data-testid="z-popup-standalone"]');

      const allZIndexes = await Promise.all([
        getZIndex(overlay),
        getZIndex(modalOverlay),
        getZIndex(nested),
        getZIndex(standalone),
      ]);

      // Every z-index should be unique (global counter ensures this)
      const unique = new Set(allZIndexes);
      expect(unique.size).toBe(allZIndexes.length);
    });
  });

  // ── CSS variable resolution chain ──

  test.describe('CSS variable resolution', () => {
    test('overlay resolves z-index through z-(--z-index) class + --z-index var', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');

      // 1. Element has the z-(--z-index) class
      const hasClass = await overlay.evaluate(
        el => el.classList.contains('z-(--z-index)') || el.className.includes('z-(--z-index)')
      );
      expect(hasClass).toBe(true);

      // 2. --z-index inline variable is set
      const inlineVar = await getCSSVar(overlay, '--z-index');
      expect(inlineVar).toBeTruthy();

      // 3. Computed z-index matches the variable value
      const computedZ = await getZIndex(overlay);
      expect(computedZ).toBe(parseInt(inlineVar, 10));
    });

    test('popup resolves z-index through z-(--z-index) class + --z-index var', async ({ page }) => {
      const popup = page.locator('[data-testid="z-popup-standalone"]');

      const hasClass = await popup.evaluate(
        el => el.classList.contains('z-(--z-index)') || el.className.includes('z-(--z-index)')
      );
      expect(hasClass).toBe(true);

      const inlineVar = await getCSSVar(popup, '--z-index');
      expect(inlineVar).toBeTruthy();

      const computedZ = await getZIndex(popup);
      expect(computedZ).toBe(parseInt(inlineVar, 10));
    });

    test('no inline z-index property (only --z-index CSS variable)', async ({ page }) => {
      const overlay = page.locator('[data-testid="z-overlay-standalone"]');
      const popup = page.locator('[data-testid="z-popup-standalone"]');
      const modalOverlay = page.locator('[data-testid="z-modal-overlay"]');

      // None should have style.zIndex set directly — only --z-index variable
      for (const el of [overlay, popup, modalOverlay]) {
        const directZIndex = await el.evaluate(
          (e) => (e as HTMLElement).style.zIndex
        );
        expect(directZIndex).toBe('');
      }
    });
  });
});

// ── Nested-overlay behavior bug fixes (2026-08-10) ────────────────────────────

async function present(page: Page, id: string): Promise<boolean> {
  return (await page.locator(`[data-testid="${id}"]`).count()) > 0;
}

test.describe('Nested-overlay behavior bug fixes (2026-08-10)', () => {
  // BUG-01: a Popup that is a React child of a Modal renders ABOVE the backdrop.
  test('a Popup nested inside a Modal outranks the modal backdrop', async ({ page }) => {
    await page.locator('[data-testid="mb-open"]').click();
    await page.locator('[data-testid="mb-overlay"]').waitFor({ state: 'visible' });
    await page.locator('[data-testid="mb-popup"]').waitFor({ state: 'visible' });
    const modalZ = await getZIndex(page.locator('[data-testid="mb-overlay"]'));
    const popupZ = await getZIndex(page.locator('[data-testid="mb-popup"]'));
    expect(popupZ).toBeGreaterThan(modalZ);
  });

  // BUG-02: Escape closes the inner popup, leaving the modal open.
  test('Escape closes the inner popup, not the whole Modal', async ({ page }) => {
    await page.locator('[data-testid="mb-open"]').click();
    await page.locator('[data-testid="mb-overlay"]').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    expect(await present(page, 'mb-overlay')).toBe(true); // modal stays open
    expect(await present(page, 'mb-popup')).toBe(false); // inner popup closed
  });

  // BUG-09: a Modal whose opener removed itself has nothing to return focus to. It must not
  // send focus to the first focusable element of the page instead: that scrolls to the top.
  test('closing a Modal whose opener is gone does not jump to the top of the page', async ({ page }) => {
    const open = page.locator('[data-testid="mb-rf-open"]');
    await open.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);

    // opened from the keyboard: a mouse press would also dismiss an unrelated open tooltip on the
    // page, and that tooltip's own focus handling would then race with what is checked here
    await open.focus();
    await page.keyboard.press('Enter');
    await page.locator('[data-testid="mb-rf-modal"]').waitFor({ state: 'visible' });
    await page.waitForTimeout(60);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="mb-rf-modal"]')).toHaveCount(0);
    // give a deferred focus move the frames it would need
    await page.waitForTimeout(150);

    const firstFocusable = page.locator('[data-testid="bare-button"]');
    await expect(firstFocusable).not.toBeFocused();
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore)).toBeLessThanOrEqual(1);
  });
});
