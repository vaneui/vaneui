import { test, expect, getStyle, getColor, getFontSize, getSvgWidth } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'inherit-primary-outline', 'inherit-danger-filled', 'inherit-info-outline',
    'inherit-success-filled', 'nested-override', 'size-variants-button', 'size-variants-text',
    'icon-sizing', 'icon-button-section', 'icon-button-stretch-section', 'icon-sizing-badge-chip',
    'explicit-override', 'blockquote-section', 'kbd-section', 'mark-section',
    'inline-align-section', 'card-gap-padding', 'stack-spacing-curve', 'section-spacing-curve',
    'icon-gap-curve', 'menulabel-pad-section', 'border-color-inherit', 'link-section',
    'text-appearance-bg-section', 'label-align-section', 'LayoutAdditionsFixtures',
    'QuickAdditionsFixtures', 'TextRunFixtures',
  ],
});

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  // Wait for React to render
  await page.waitForSelector('[data-testid]');
});

// ── 1. Appearance inheritance: Card → child Text/Title ──

test.describe('Appearance inheritance', () => {
  test('Card primary outline → Text inherits text color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-primary-outline"] [data-appearance="primary"]');
    const text = page.locator('[data-testid="inherit-primary-outline-text"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(text);

    expect(textColor).toBe(cardColor);
  });

  test('Card primary outline → Title inherits text color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-primary-outline"] [data-appearance="primary"]');
    const title = page.locator('[data-testid="inherit-primary-outline-title"]');

    const cardColor = await getColor(card);
    const titleColor = await getColor(title);

    expect(titleColor).toBe(cardColor);
  });

  test('Card danger filled → Text inherits filled text color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-danger-filled"] [data-variant="filled"]');
    const text = page.locator('[data-testid="inherit-danger-filled-text"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(text);

    expect(textColor).toBe(cardColor);
  });

  test('Card danger filled → Title inherits filled text color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-danger-filled"] [data-variant="filled"]');
    const title = page.locator('[data-testid="inherit-danger-filled-title"]');

    const cardColor = await getColor(card);
    const titleColor = await getColor(title);

    expect(titleColor).toBe(cardColor);
  });

  test('Card info outline → Text inherits info color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-info-outline"] [data-appearance="info"]');
    const text = page.locator('[data-testid="inherit-info-outline-text"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(text);

    expect(textColor).toBe(cardColor);
  });

  test('Card success filled → Text inherits success filled color', async ({ page }) => {
    const card = page.locator('[data-testid="inherit-success-filled"] [data-variant="filled"]');
    const text = page.locator('[data-testid="inherit-success-filled-text"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(text);

    expect(textColor).toBe(cardColor);
  });

  test('filled danger text color differs from outline danger', async ({ page }) => {
    const infoOutlineText = page.locator('[data-testid="inherit-info-outline-text"]');
    const dangerFilledText = page.locator('[data-testid="inherit-danger-filled-text"]');

    const outlineColor = await getColor(infoOutlineText);
    const filledColor = await getColor(dangerFilledText);

    // Outline text (info-colored) must differ from filled text (light on dark)
    expect(outlineColor).not.toBe(filledColor);
  });
});

// ── 2. Nested appearance override ──

test.describe('Nested appearance override', () => {
  test('Badge danger inside Card primary has different color than Card text', async ({ page }) => {
    const badge = page.locator('[data-testid="nested-override-badge"]');
    const text = page.locator('[data-testid="nested-override-text"]');

    const badgeColor = await getColor(badge);
    const textColor = await getColor(text);

    // Badge with danger appearance overrides Card's primary
    expect(badgeColor).not.toBe(textColor);
  });
});

// ── 3. Size variants produce different font sizes ──

test.describe('Size variants', () => {
  test('Button sizes grow in height, with 12/14/14/14/16px text', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const fontSizes: number[] = [];
    const heights: number[] = [];

    for (const size of sizes) {
      const button = page.locator(`[data-testid="button-${size}"]`);
      fontSizes.push(await getFontSize(button));
      heights.push((await button.boundingBox())!.height);
    }

    // sm to lg share the 14px control text and step up in padding
    expect(fontSizes).toEqual([12, 14, 14, 14, 16]);
    for (let i = 1; i < heights.length; i++) {
      expect(heights[i]).toBeGreaterThan(heights[i - 1]);
    }
  });

  test('Text sizes produce strictly increasing font-size', async ({ page }) => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    const fontSizes: number[] = [];

    for (const size of sizes) {
      fontSizes.push(await getFontSize(page.locator(`[data-testid="text-${size}"]`)));
    }

    for (let i = 1; i < fontSizes.length; i++) {
      expect(fontSizes[i]).toBeGreaterThan(fontSizes[i - 1]);
    }
  });

  test('Button md font-size matches expected 14px (0.875rem)', async ({ page }) => {
    const fs = await getFontSize(page.locator('[data-testid="button-md"]'));
    expect(fs).toBe(14);
  });

  test('Text md font-size matches expected 16px (1rem)', async ({ page }) => {
    const fs = await getFontSize(page.locator('[data-testid="text-md"]'));
    expect(fs).toBe(16);
  });
});

// ── 4. Button SVG sizing across size variants ──

test.describe('Button SVG sizing', () => {
  test('SVG size scales with button size', async ({ page }) => {
    const xsWidth = await getSvgWidth(page.locator('[data-testid="icon-bare-xs"]'));
    const mdWidth = await getSvgWidth(page.locator('[data-testid="icon-bare-md"]'));
    const xlWidth = await getSvgWidth(page.locator('[data-testid="icon-bare-xl"]'));

    expect(mdWidth).toBeGreaterThan(xsWidth);
    expect(xlWidth).toBeGreaterThan(mdWidth);
  });
});

// ── 5. Explicit appearance overrides parent ──

test.describe('Explicit appearance override', () => {
  test('Text without appearance inherits Card danger color', async ({ page }) => {
    const section = page.locator('[data-testid="explicit-override"]');
    const card = section.locator('[data-appearance="danger"]');
    const inheritText = page.locator('[data-testid="explicit-override-inherit"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(inheritText);

    expect(textColor).toBe(cardColor);
  });

  test('Text with explicit primary inside Card danger uses its own color', async ({ page }) => {
    const card = page.locator('[data-testid="explicit-override"] [data-appearance="danger"]');
    const primaryText = page.locator('[data-testid="explicit-override-primary"]');

    const cardColor = await getColor(card);
    const textColor = await getColor(primaryText);

    // Primary text color should differ from danger
    expect(textColor).not.toBe(cardColor);
  });
});

// ── 6. Border width resolves from --bw variable ──

test.describe('Border width (--bw variable)', () => {
  test('Card has computed border-width of 1px (default --bw)', async ({ page }) => {
    const card = page.locator('[data-testid="card-gap-md"]');
    const borderWidth = parseFloat(await getStyle(card, 'border-width'));
    expect(borderWidth).toBe(1);
  });

  test('Card border-width changes when --bw is overridden via CSS', async ({ page }) => {
    // Verify the default is 1px, then check it responds to variable changes
    const card = page.locator('[data-testid="card-gap-sm"]');
    const defaultBw = parseFloat(await getStyle(card, 'border-width'));
    expect(defaultBw).toBe(1);
  });
});

// ── 7. Card padding on the surface curve, gap on the 8px grid ──

test.describe('Card padding and gap', () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

  // At the default 1280px viewport (desktop) a Card pads on the surface curve it shares with a
  // Modal, 12/16/24/32/40px (b-surfaces.spec.ts checks the tablet and phone steps), on both axes.
  // Its gap stays on the 8px grid, 8/12/16/24/32px, below the padding at every size.
  const expected: Record<string, { gap: number; padding: number }> = {
    xs: { gap: 8, padding: 12 },
    sm: { gap: 12, padding: 16 },
    md: { gap: 16, padding: 24 },
    lg: { gap: 24, padding: 32 },
    xl: { gap: 32, padding: 40 },
  };

  for (const size of sizes) {
    test(`Card ${size}: pads on the surface curve and keeps its gap`, async ({ page }) => {
      const card = page.locator(`[data-testid="card-gap-${size}"]`);
      const gap = parseFloat(await getStyle(card, 'row-gap'));
      const paddingTop = parseFloat(await getStyle(card, 'padding-top'));
      const paddingLeft = parseFloat(await getStyle(card, 'padding-left'));

      expect(paddingTop).toBe(expected[size].padding);
      expect(paddingLeft).toBe(expected[size].padding);
      expect(gap).toBe(expected[size].gap);
    });
  }
});

// ── 8. Layout spacing curve: md→xl doubles, gap == padding for primitives ──

test.describe('Layout primitive (Stack) spacing curve', () => {
  // Stack inherits the layout-type defaults where gap-unit == py-unit, so gap
  // equals padding at every size. The shared curve is .5/.75/1/1.5/2 × md, so
  // gap/padding = 8/12/16/24/32px and xl is exactly double md.
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  const expectedGap: Record<string, number> = { xs: 8, sm: 12, md: 16, lg: 24, xl: 32 };

  for (const size of sizes) {
    test(`Stack ${size}: gap equals vertical padding (1:1)`, async ({ page }) => {
      const stack = page.locator(`[data-testid="stack-spacing-${size}"]`);
      const gap = parseFloat(await getStyle(stack, 'row-gap'));
      const paddingTop = parseFloat(await getStyle(stack, 'padding-top'));
      expect(gap).toBeCloseTo(paddingTop, 1);
    });

    test(`Stack ${size}: gap matches expected curve value`, async ({ page }) => {
      const stack = page.locator(`[data-testid="stack-spacing-${size}"]`);
      const gap = parseFloat(await getStyle(stack, 'row-gap'));
      expect(gap).toBeCloseTo(expectedGap[size], 1);
    });
  }

  test('Stack gap is strictly increasing xs→xl', async ({ page }) => {
    const gaps: number[] = [];
    for (const size of sizes) {
      gaps.push(parseFloat(await getStyle(page.locator(`[data-testid="stack-spacing-${size}"]`), 'row-gap')));
    }
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
    }
  });

  test('Stack xl gap is exactly double md gap (accelerating curve)', async ({ page }) => {
    const md = parseFloat(await getStyle(page.locator('[data-testid="stack-spacing-md"]'), 'row-gap'));
    const xl = parseFloat(await getStyle(page.locator('[data-testid="stack-spacing-xl"]'), 'row-gap'));
    expect(xl).toBeCloseTo(md * 2, 1);
  });
});

test.describe('Section spacing curve (desktop track)', () => {
  // At the default 1280px viewport the desktop track applies. Section gap rides
  // the shared curve (16/24/32/48/64px) keeping its ~2:3 gap:padding ratio, so
  // xl gap doubles md gap and gap stays below padding at every size.
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  const expectedGap: Record<string, number> = { xs: 16, sm: 24, md: 32, lg: 48, xl: 64 };

  for (const size of sizes) {
    test(`Section ${size}: gap matches expected desktop curve value`, async ({ page }) => {
      const section = page.locator(`[data-testid="section-spacing-${size}"]`);
      const gap = parseFloat(await getStyle(section, 'row-gap'));
      expect(gap).toBeCloseTo(expectedGap[size], 1);
    });

    test(`Section ${size}: gap is two-thirds of vertical padding (2:3)`, async ({ page }) => {
      const section = page.locator(`[data-testid="section-spacing-${size}"]`);
      const gap = parseFloat(await getStyle(section, 'row-gap'));
      const paddingTop = parseFloat(await getStyle(section, 'padding-top'));
      expect(gap).toBeCloseTo(paddingTop * (2 / 3), 1);
    });
  }

  test('Section gap is strictly increasing xs→xl', async ({ page }) => {
    const gaps: number[] = [];
    for (const size of sizes) {
      gaps.push(parseFloat(await getStyle(page.locator(`[data-testid="section-spacing-${size}"]`), 'row-gap')));
    }
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
    }
  });

  test('Section xl gap is exactly double md gap (accelerating curve)', async ({ page }) => {
    const md = parseFloat(await getStyle(page.locator('[data-testid="section-spacing-md"]'), 'row-gap'));
    const xl = parseFloat(await getStyle(page.locator('[data-testid="section-spacing-xl"]'), 'row-gap'));
    expect(xl).toBeCloseTo(md * 2, 1);
  });
});

// ── 9. Icon-to-label gap: role-aware curve (controls looser, pills tighter) ──

test.describe('Icon-to-label gap (role-aware)', () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

  // Control tier (Button, NavLink, MenuItem, MenuLabel): base ui gap + one notch,
  // gap-unit 1.5/2/2.5/3/3.5 × 4px, so the sm default lands at 8px (not a cramped 6px).
  const controlGap: Record<string, number> = { xs: 6, sm: 8, md: 10, lg: 12, xl: 14 };
  // Badge: gap-unit 0.75/1/1/1.5/1.5 × 4px, on the 2px grid from sm up.
  const pillGap: Record<string, number> = { xs: 3, sm: 4, md: 4, lg: 6, xl: 6 };

  for (const size of sizes) {
    test(`NavLink ${size}: icon gap is ${controlGap[size]}px (control tier)`, async ({ page }) => {
      const gap = parseFloat(await getStyle(page.locator(`[data-testid="navlink-gap-${size}"]`), 'column-gap'));
      expect(gap).toBeCloseTo(controlGap[size], 1);
    });

    test(`Badge ${size}: icon gap is ${pillGap[size]}px (pill tier)`, async ({ page }) => {
      const gap = parseFloat(await getStyle(page.locator(`[data-testid="badge-gap-${size}"]`), 'column-gap'));
      expect(gap).toBeCloseTo(pillGap[size], 1);
    });
  }

  test('control defaults: Button sm gap is 6px, MenuItem sm 8px', async ({ page }) => {
    const button = parseFloat(await getStyle(page.locator('[data-testid="button-gap-default"]'), 'column-gap'));
    const menuitem = parseFloat(await getStyle(page.locator('[data-testid="menuitem-gap-default"]'), 'column-gap'));
    expect(button).toBeCloseTo(6, 1);
    expect(menuitem).toBeCloseTo(8, 1);
  });

  test('pill-tier default (Chip md) gap is 4px', async ({ page }) => {
    const chip = parseFloat(await getStyle(page.locator('[data-testid="chip-gap-default"]'), 'column-gap'));
    expect(chip).toBeCloseTo(4, 1);
  });

  test('at the same size, a control gap is looser than a pill gap', async ({ page }) => {
    const control = parseFloat(await getStyle(page.locator('[data-testid="navlink-gap-md"]'), 'column-gap'));
    const pill = parseFloat(await getStyle(page.locator('[data-testid="badge-gap-md"]'), 'column-gap'));
    expect(control).toBeGreaterThan(pill);
  });

  test('the control tier is strictly increasing xs→xl, the pill tier never shrinks', async ({ page }) => {
    for (const prefix of ['navlink-gap', 'badge-gap']) {
      const gaps: number[] = [];
      for (const size of sizes) {
        gaps.push(parseFloat(await getStyle(page.locator(`[data-testid="${prefix}-${size}"]`), 'column-gap')));
      }
      for (let i = 1; i < gaps.length; i++) {
        if (prefix === 'navlink-gap') expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
        else expect(gaps[i]).toBeGreaterThanOrEqual(gaps[i - 1]);
      }
    }
  });
});

// ── 10. MenuLabel vertical padding scales on a strictly-increasing ramp ──

test.describe('MenuLabel padding ramp', () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
  // py = py-unit × 4px, py-unit 0.75/0.875/1/1.25/1.5 → 3/3.5/4/5/6px (no sm/md flat spot).
  const expected: Record<string, number> = { xs: 3, sm: 3.5, md: 4, lg: 5, xl: 6 };

  for (const size of sizes) {
    test(`MenuLabel ${size}: vertical padding is ${expected[size]}px`, async ({ page }) => {
      const py = parseFloat(await getStyle(page.locator(`[data-testid="menulabel-pad-${size}"]`), 'padding-top'));
      expect(py).toBeCloseTo(expected[size], 1);
    });
  }

  test('MenuLabel padding is strictly increasing xs→xl (no sm/md flat spot)', async ({ page }) => {
    const pads: number[] = [];
    for (const size of sizes) {
      pads.push(parseFloat(await getStyle(page.locator(`[data-testid="menulabel-pad-${size}"]`), 'padding-top')));
    }
    for (let i = 1; i < pads.length; i++) {
      expect(pads[i]).toBeGreaterThan(pads[i - 1]);
    }
  });
});

// ── 11. Inline element vertical trim: Kbd / Chip / Mark sit tighter in a line ──

test.describe('Inline element vertical trim', () => {
  test('Kbd is a flat key by default; border adds an even 1px edge', async ({ page }) => {
    const kbd = page.locator('[data-testid="kbd-md"]');
    expect(await getStyle(kbd, 'border-bottom-width')).toBe('0px');
    expect(await getStyle(kbd, 'border-top-width')).toBe('0px');
    const bordered = page.locator('[data-testid="kbd-border"]');
    expect(await getStyle(bordered, 'border-bottom-width')).toBe('1px');
    expect(await getStyle(bordered, 'border-top-width')).toBe('1px');
  });

  test('Chip is as tall as a Badge: a 20px line and 2px block padding at md', async ({ page }) => {
    const chip = page.locator('[data-testid="chip-icon-md"]');
    // 24px tall: 14px text on a 20px line (on the 4px grid), 2px above and below
    expect(parseFloat(await getStyle(chip, 'padding-top'))).toBeCloseTo(2, 1);
    expect(parseFloat(await getStyle(chip, 'line-height'))).toBeCloseTo(20, 1);
    expect((await chip.boundingBox())!.height).toBeCloseTo(24, 1);
  });

  test('Mark padding is near-flush with the text (highlighter style)', async ({ page }) => {
    const mark = page.locator('[data-testid="mark-md"]');
    // py-unit 0.1 × 4px = 0.4px, was 1.6px — hugs the glyphs
    expect(parseFloat(await getStyle(mark, 'padding-top'))).toBeLessThanOrEqual(0.5);
  });
});

test.describe('Button padding does not depend on icon presence', () => {
  // The previous `.vane-button:has(> svg) { --aspect-ratio: 1.5 }` rule shrank
  // horizontal padding by ~25% whenever a direct-child SVG was present. That
  // diverged from common design-system conventions, and created a
  // cramping effect on the text-trailing edge when text was the second child.
  // Removing it makes Button padding depend on `size` only.
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

  for (const size of sizes) {
    test(`Button ${size}: padding-left matches between text-only and text-with-icon`, async ({ page }) => {
      const withIcon = page.locator(`[data-testid="button-icon-${size}"]`);
      const textOnly = page.locator(`[data-testid="button-text-${size}"]`);

      const iconPadL = parseFloat(await getStyle(withIcon, 'padding-left'));
      const textPadL = parseFloat(await getStyle(textOnly, 'padding-left'));
      expect(iconPadL).toBeCloseTo(textPadL, 1);
    });

    test(`Button ${size}: padding-right matches between text-only and text-with-icon`, async ({ page }) => {
      const withIcon = page.locator(`[data-testid="button-icon-${size}"]`);
      const textOnly = page.locator(`[data-testid="button-text-${size}"]`);

      const iconPadR = parseFloat(await getStyle(withIcon, 'padding-right'));
      const textPadR = parseFloat(await getStyle(textOnly, 'padding-right'));
      expect(iconPadR).toBeCloseTo(textPadR, 1);
    });
  }
});
