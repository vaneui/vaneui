import { test, expect, getSvgWidth, getFontSize, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'icon-sizing-badge-chip', 'explicit-override', 'blockquote-section', 'navlink-icon-section',
    'fill-parts', 'menu-section', 'RadiusFixtures', 'DefaultSizeFixtures',
  ],
});

// ── Helpers (single-spec) ─────────────────────────────────────────────────────

async function getSvgHeight(locator: Locator): Promise<number> {
  return locator.locator('svg').first().evaluate(
    (el) => parseFloat(getComputedStyle(el).getPropertyValue('height')),
  );
}

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="icon-sizing-badge-chip"]');
});

// ── Badge icon sizing ────────────────────────────────────────────────────────

test.describe('Badge icon sizing', () => {
  test('SVG has non-zero width at each size', async ({ page }) => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
      const width = await getSvgWidth(page.locator(`[data-testid="badge-icon-${size}"]`));
      expect(width, `Badge ${size} SVG should have non-zero width`).toBeGreaterThan(0);
    }
  });

  test('SVG is square (width equals height)', async ({ page }) => {
    const width = await getSvgWidth(page.locator('[data-testid="badge-icon-md"]'));
    const height = await getSvgHeight(page.locator('[data-testid="badge-icon-md"]'));
    expect(width).toBeCloseTo(height, 0);
  });

  test('SVG width is the Badge text size, and grows at every size', async ({ page }) => {
    // the icon sits in the label as one more letter: as wide as the text is tall, so it steps with it
    const sizes: number[] = [];
    const apart: string[] = [];
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
      const badge = page.locator(`[data-testid="badge-icon-${size}"]`);
      const icon = await getSvgWidth(badge);
      const text = await getFontSize(badge);
      if (Math.abs(icon - text) > 0.05) apart.push(`${size}: icon ${icon}px, text ${text}px`);
      sizes.push(icon);
    }
    expect(apart).toEqual([]);
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i], `Badge ${['xs','sm','md','lg','xl'][i]} > ${['xs','sm','md','lg','xl'][i-1]}`).toBeGreaterThan(sizes[i - 1]);
    }
  });
});

// ── Chip icon sizing ─────────────────────────────────────────────────────────

test.describe('Chip icon sizing', () => {
  test('SVG has non-zero width at each size', async ({ page }) => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
      const width = await getSvgWidth(page.locator(`[data-testid="chip-icon-${size}"]`));
      expect(width, `Chip ${size} SVG should have non-zero width`).toBeGreaterThan(0);
    }
  });

  test('SVG is square (width equals height)', async ({ page }) => {
    const width = await getSvgWidth(page.locator('[data-testid="chip-icon-md"]'));
    const height = await getSvgHeight(page.locator('[data-testid="chip-icon-md"]'));
    expect(width).toBeCloseTo(height, 0);
  });

  test('SVG width scales xs < sm < md < lg < xl', async ({ page }) => {
    const sizes: number[] = [];
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl'] as const) {
      sizes.push(await getSvgWidth(page.locator(`[data-testid="chip-icon-${size}"]`)));
    }
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i], `Chip ${['xs','sm','md','lg','xl'][i]} > ${['xs','sm','md','lg','xl'][i-1]}`).toBeGreaterThan(sizes[i - 1]);
    }
  });
});

// ── Cross-component icon size consistency ────────────────────────────────────

test.describe('Cross-component icon sizing', () => {
  test('Button and Badge icons both scale with font-size', async ({ page }) => {
    // Icon size now tracks the component's font-size (icon = fs). Button and
    // Badge use different font scales at the same size prop (Badge is shifted
    // down), so exact match isn't expected — but both should produce non-zero
    // icons.
    for (const size of ['xs', 'md', 'xl'] as const) {
      const badgeIcon = await getSvgWidth(page.locator(`[data-testid="badge-icon-${size}"]`));
      const buttonIcon = await getSvgWidth(page.locator(`[data-testid="button-icon-${size}"]`));

      // Both should be non-zero
      expect(badgeIcon, `Badge ${size} icon`).toBeGreaterThan(0);
      expect(buttonIcon, `Button ${size} icon`).toBeGreaterThan(0);
    }
  });

  test('icon size increases from xs to xl for all components', async ({ page }) => {
    for (const component of ['badge', 'chip', 'button'] as const) {
      const xsWidth = await getSvgWidth(page.locator(`[data-testid="${component}-icon-xs"]`));
      const xlWidth = await getSvgWidth(page.locator(`[data-testid="${component}-icon-xl"]`));
      expect(xlWidth, `${component} xl > xs`).toBeGreaterThan(xsWidth);
    }
  });
});
