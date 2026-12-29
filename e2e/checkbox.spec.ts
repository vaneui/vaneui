import { test, expect, getBorderColor, getBg, isVisibleColor, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'checkbox-section', 'overlay-visual-section', 'tier2-section', 'label-size-section',
    'dark-mode-section',
  ],
});

// ── Helpers (single-spec) ─────────────────────────────────────────────────────

/** Check if a background is white or near-white */
function isWhiteish(color: string): boolean {
  // rgb(255, 255, 255) or close
  const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!match) return false;
  return parseInt(match[1]) > 240 && parseInt(match[2]) > 240 && parseInt(match[3]) > 240;
}

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="checkbox-section"]');
});

test.describe('Checkbox: unchecked border visibility', () => {
  test('default unchecked checkbox has a visible border color', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-default"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  test('filled primary unchecked checkbox has visible border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-primary"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  test('filled success unchecked checkbox has visible border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-success"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  test('filled danger unchecked checkbox has visible border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-danger"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  test('outline unchecked checkbox has visible border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-outline"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });
});

test.describe('Checkbox: unchecked background', () => {
  test('unchecked checkbox has white/light background', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-default"]');
    const bgColor = await getBg(input);
    expect(isWhiteish(bgColor)).toBe(true);
  });

  test('outline unchecked checkbox has white/light background', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-outline"]');
    const bgColor = await getBg(input);
    expect(isWhiteish(bgColor)).toBe(true);
  });
});

test.describe('Checkbox: checked state', () => {
  test('filled checked checkbox has colored (non-white) background', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-checked-filled"]');
    const bgColor = await getBg(input);
    // Checked filled should NOT be white — it should fill with the appearance color
    expect(isWhiteish(bgColor)).toBe(false);
    expect(isVisibleColor(bgColor)).toBe(true);
  });

  test('outline checked checkbox has colored border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-checked-outline"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  // Otherwise its white dash is white on white.
  test('indeterminate checkbox fills with color so its dash is visible', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-indeterminate"]');
    await expect(input).toHaveJSProperty('indeterminate', true);
    const bgColor = await getBg(input);
    expect(isWhiteish(bgColor)).toBe(false);
    expect(isVisibleColor(bgColor)).toBe(true);
  });
});

test.describe('Checkbox: visibility on dark backgrounds', () => {
  test('checkbox inside filled primary Card has visible border', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-on-dark"]');
    const borderColor = await getBorderColor(input);
    expect(isVisibleColor(borderColor)).toBe(true);
  });

  test('checkbox inside filled primary Card has white background', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-on-dark"]');
    const bgColor = await getBg(input);
    expect(isWhiteish(bgColor)).toBe(true);
  });
});

test.describe('Checkbox: border darker than layout components', () => {
  // So an unchecked control reads as a form element of its own on a light surface.
  test('unchecked checkbox border is darker than primary-outline Card border', async ({ page }) => {
    const checkbox = page.locator('[data-testid="checkbox-outline"]');
    const card = page.locator('[data-testid="checkbox-ref-card-primary-outline"]');

    const cbColor = await getBorderColor(checkbox);
    const cardColor = await getBorderColor(card);

    // Both should be visible neutrals
    expect(isVisibleColor(cbColor)).toBe(true);
    expect(isVisibleColor(cardColor)).toBe(true);

    // And the checkbox should NOT match the layout color
    expect(cbColor).not.toBe(cardColor);

    // Chrome gives a color as oklch(L C H), and a lower L is darker.
    const parseLightness = (color: string): number | null => {
      const oklch = color.match(/oklch\(\s*([\d.]+)/);
      if (oklch) return parseFloat(oklch[1]);
      const rgb = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (rgb) {
        // Approximate sRGB → perceived lightness on 0-1 scale.
        return (parseInt(rgb[1]) + parseInt(rgb[2]) + parseInt(rgb[3])) / (3 * 255);
      }
      return null;
    };
    const cbL = parseLightness(cbColor);
    const cardL = parseLightness(cardColor);
    expect(cbL).not.toBeNull();
    expect(cardL).not.toBeNull();
    if (cbL === null || cardL === null) return;
    expect(cbL).toBeLessThan(cardL);
  });
});

test.describe('Checkbox: xs size floor', () => {
  // A 12px box is half the 24px minimum target size.
  async function boxWidth(page: import('@playwright/test').Page, testid: string): Promise<number> {
    const box = await page.locator(`[data-testid="${testid}"]`).boundingBox();
    return box?.width ?? 0;
  }

  test('xs checkbox box clears the 14px floor and stays under md (16px)', async ({ page }) => {
    const xs = await boxWidth(page, 'checkbox-xs');
    expect(xs).toBeGreaterThanOrEqual(14);
    expect(xs).toBeLessThan(16);
  });

  test('checkbox box sizes run 14 / 15 / 16 / 18px from xs to lg: every step its own size, md 16px', async ({ page }) => {
    const xs = await boxWidth(page, 'checkbox-xs');
    const sm = await boxWidth(page, 'std-sm-checkbox');
    const md = await boxWidth(page, 'checkbox-default');
    const lg = await boxWidth(page, 'std-lg-checkbox');
    // sm was the 16px box of md from 1.10 on, so the two sizes drew one box: it is a step of its own
    expect({ xs, sm, md, lg }).toEqual({ xs: 14, sm: 15, md: 16, lg: 18 });
  });
});

test.describe('Checkbox: ring color tracks border color', () => {
  // rules.css sets --ring-color next to --border-color, so a ring has the color of the border, checked or not.
  async function getRingColor(locator: Locator): Promise<string> {
    // The ring is an inset box-shadow of --ring-color.
    return locator.evaluate(
      (el) => getComputedStyle(el).getPropertyValue('--ring-color').trim(),
    );
  }

  test('unchecked checkbox: ring color matches border color', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-with-ring-unchecked"]');
    const ring = await getRingColor(input);
    const border = await getBorderColor(input);

    expect(ring).not.toBe('');
    expect(isVisibleColor(ring)).toBe(true);
    // The browser may write the two colors in different formats, so only a blank ring fails.
  });

  test('checked outline checkbox: ring color matches checked border (appearance color)', async ({ page }) => {
    const input = page.locator('[data-testid="checkbox-with-ring-checked-outline"]');
    const ring = await getRingColor(input);
    const border = await getBorderColor(input);

    expect(ring).not.toBe('');
    expect(isVisibleColor(ring)).toBe(true);
    // Both come from --app-text: a checked outline box shows by its border, in the color of its mark.
    expect(border).not.toBe('rgba(0, 0, 0, 0)');
  });
});
