import { test, expect, getBg, getColor, getStyle, getContrastRatio, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'fill-parts', 'variant-inherit', 'ghost-variant', 'menu-section', 'tier2-section',
  ],
});

// WCAG AA requires 4.5:1 for normal text, 3:1 for large text.
// Filled text is often small (a Badge, a Chip, a small Button label), so the
// filled pairs are held to 4.5:1. schemeTokens.test.ts checks the same pairs
// from the token values.
const WCAG_AA_TEXT = 4.5;

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="variant-inherit"]');
});

// =========================================================================
// Filled text contrast: text must be readable against filled backgrounds
// =========================================================================

test.describe('Filled text contrast (WCAG)', () => {
  // ALL appearances — accent/tertiary were previously untested, which is
  // how a low-contrast filled pair shipped
  const appearances = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

  for (const appearance of appearances) {
    test(`${appearance} filled: text has at least 4.5:1 contrast against background`, async ({ page }) => {
      const card = page.locator(`[data-testid="vi-contrast-${appearance}"]`);
      const text = page.locator(`[data-testid="vi-contrast-text-${appearance}"]`);

      const ratio = await getContrastRatio(text, card);

      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    });
  }

  test('different appearances produce different text colors on filled backgrounds', async ({ page }) => {
    const colors: string[] = [];
    for (const appearance of appearances) {
      const text = page.locator(`[data-testid="vi-contrast-text-${appearance}"]`);
      colors.push(await getColor(text));
    }
    // At least some colors should differ (not all identical white)
    const unique = new Set(colors);
    expect(unique.size).toBeGreaterThan(1);
  });
});

// =========================================================================
// Identity components inside filled parents
// =========================================================================

test.describe('Identity components in filled context', () => {
  test('Mark keeps its warning color inside a filled Card', async ({ page }) => {
    const mark = page.locator('[data-testid="vi-mark-in-filled"]');
    const card = page.locator('[data-testid="vi-identity-card"]');

    const markColor = await getColor(mark);
    const cardColor = await getColor(card);

    // Mark should NOT inherit Card's text color — it has its own identity
    expect(markColor).not.toBe(cardColor);
  });

  test('Chip keeps its secondary color inside a filled Card', async ({ page }) => {
    const chip = page.locator('[data-testid="vi-chip-in-filled"]');
    const card = page.locator('[data-testid="vi-identity-card"]');

    const chipColor = await getColor(chip);
    const cardColor = await getColor(card);

    expect(chipColor).not.toBe(cardColor);
  });

  // no single link tint reads on both light and dark fills, so a Link takes the fill's text color and keeps its underline
  test('Link inside a filled Card is readable and still underlined', async ({ page }) => {
    const link = page.locator('[data-testid="vi-link-in-filled"]');
    const card = page.locator('[data-testid="vi-identity-card"]');

    expect(await getContrastRatio(link, card)).toBeGreaterThanOrEqual(4.5);
    expect(await getStyle(link, 'text-decoration-line')).toContain('underline');
  });

  test('Mark and Chip each keep a surface of their own', async ({ page }) => {
    // Both write ink text, so their identity is the surface: the Mark's highlight
    // and the Chip's gray, neither of them the Card's fill.
    const markBg = await getBg(page.locator('[data-testid="vi-mark-in-filled"]'));
    const chipBg = await getBg(page.locator('[data-testid="vi-chip-in-filled"]'));
    const cardBg = await getBg(page.locator('[data-testid="vi-identity-card"]'));

    expect(markBg).not.toBe(chipBg);
    expect(markBg).not.toBe(cardBg);
    expect(chipBg).not.toBe(cardBg);
  });
});

// =========================================================================
// Stack/Col transparency (like Row)
// =========================================================================

test.describe('Layout container transparency', () => {
  test('Stack is transparent to variant inheritance', async ({ page }) => {
    const directButton = page.locator('[data-testid="vi-button-in-filled"]');
    const throughStack = page.locator('[data-testid="vi-button-through-stack"]');

    const directColor = await getColor(directButton);
    const stackColor = await getColor(throughStack);

    expect(stackColor).toBe(directColor);
  });

  test('Col is transparent to variant inheritance', async ({ page }) => {
    const directButton = page.locator('[data-testid="vi-button-in-filled"]');
    const throughCol = page.locator('[data-testid="vi-button-through-col"]');

    const directColor = await getColor(directButton);
    const colColor = await getColor(throughCol);

    expect(colColor).toBe(directColor);
  });
});

// =========================================================================
// Nested layout inheritance: nearest ancestor wins
// =========================================================================

test.describe('Nested layout inheritance', () => {
  test('Text inside outline Stack inherits from Stack, not from filled Card', async ({ page }) => {
    const card = page.locator('[data-testid="vi-nested-stack-card"]');
    const stack = page.locator('[data-testid="vi-nested-stack-outline"]');
    const text = page.locator('[data-testid="vi-text-inherits-stack"]');

    const cardColor = await getColor(card);
    const stackColor = await getColor(stack);
    const textColor = await getColor(text);

    // Card is filled (white text), Stack is outline (dark text)
    // Text should inherit from Stack (nearest ancestor), not Card
    expect(textColor).toBe(stackColor);
    expect(textColor).not.toBe(cardColor);
  });

  test('Text inside filled danger Stack inherits danger colors, not Card primary', async ({ page }) => {
    const card = page.locator('[data-testid="vi-nested-stack-card"]');
    const dangerStack = page.locator('[data-testid="vi-nested-stack-danger"]');
    const text = page.locator('[data-testid="vi-text-inherits-danger-stack"]');

    const cardColor = await getColor(card);
    const dangerColor = await getColor(dangerStack);
    const textColor = await getColor(text);

    // Text should match danger Stack's color, not primary Card's
    expect(textColor).toBe(dangerColor);
  });

  test('outline Stack inside filled Card has different text color than Card', async ({ page }) => {
    const card = page.locator('[data-testid="vi-nested-stack-card"]');
    const stack = page.locator('[data-testid="vi-nested-stack-outline"]');

    const cardColor = await getColor(card);
    const stackColor = await getColor(stack);

    // Card is filled primary (white-ish text), Stack is outline primary (dark text)
    expect(stackColor).not.toBe(cardColor);
  });
});

// =========================================================================
// Field help/error text: pinned colors an author cannot reach from outside
// =========================================================================

// --color-text-secondary IS --color-bg-filled-secondary, so the pinned description sat at 1.00
test.describe('Field text on a filled surface', () => {
  const field = '[data-testid="tier2-field-filled"]';

  test('description and error stay readable on a filled Field', async ({ page }) => {
    const surface = page.locator(field);
    for (const [name, nth] of [['description', 0], ['error', 1]] as const) {
      const ratio = await page.locator(`${field} .vane-text`).nth(nth).evaluate(
        (el, bgSel) => {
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
          const bg = document.querySelector(bgSel) as HTMLElement;
          const a = lum(toRgb(getComputedStyle(el).color));
          const b = lum(toRgb(getComputedStyle(bg).backgroundColor));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        },
        field,
      );
      expect(ratio, `${name} contrast on a filled Field`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    }
    await expect(surface).toHaveAttribute('data-variant', 'filled');
  });

  test('a plain Field keeps its muted description', async ({ page }) => {
    const description = page.locator('[data-testid="tier2-field"] .vane-text').first();
    const body = page.locator('[data-testid="tier2-field"]');
    // still the pinned secondary token, not the surface color, when nothing is filled
    expect(await getColor(description)).not.toBe(await getColor(body));
  });
});

// =========================================================================
// Parts that paint no surface of their own, on a fill
// =========================================================================

test.describe('Breadcrumb, Table header cells and NavLink on a fill', () => {
  /** Contrast of the text against what is painted behind it: the element's own translucent
   *  background (a NavLink's active tint) composited over the surface's fill */
  async function contrastOn(page: Page, textId: string, surfaceId: string): Promise<number> {
    return page.evaluate(([textSel, surfaceSel]) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d')!;
      const paint = (...colors: string[]) => {
        ctx.clearRect(0, 0, 1, 1);
        for (const color of colors) {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };
      const lum = (rgb: number[]) => rgb
        .map((v) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        })
        .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
      const text = document.querySelector(textSel) as HTMLElement;
      const surface = document.querySelector(surfaceSel) as HTMLElement;
      const bg = paint(getComputedStyle(surface).backgroundColor, getComputedStyle(text).backgroundColor);
      const fg = paint(getComputedStyle(surface).backgroundColor, getComputedStyle(text).backgroundColor, getComputedStyle(text).color);
      const [a, b] = [lum(fg), lum(bg)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }, [`[data-testid="${textId}"]`, `[data-testid="${surfaceId}"]`]);
  }

  for (const appearance of ['primary', 'success'] as const) {
    test(`${appearance} filled Card: the trail, the current page, a header cell and NavLinks are readable`, async ({ page }) => {
      const surface = `fill-parts-${appearance}`;
      for (const part of ['crumb', 'current', 'th', 'nav', 'nav-active']) {
        const ratio = await contrastOn(page, `${surface}-${part}`, surface);
        expect(ratio, `${part} on a ${appearance} fill`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      }
    });
  }

  test('a Breadcrumb ignores the deprecated filled and ghost props and keeps its text colors', async ({ page }) => {
    const outlineLink = await getColor(page.locator('[data-testid="bc-own-outline-link"]'));
    const outlineCurrent = await getColor(page.locator('[data-testid="bc-own-outline-current"]'));
    // the trail is muted, the current page in the strong color
    expect(outlineLink).not.toBe(outlineCurrent);
    expect(await getColor(page.locator('[data-testid="bc-own-filled-link"]'))).toBe(outlineLink);
    expect(await getColor(page.locator('[data-testid="bc-own-filled-current"]'))).toBe(outlineCurrent);
    expect(await getColor(page.locator('[data-testid="bc-own-ghost-link"]'))).toBe(outlineLink);
  });
});
