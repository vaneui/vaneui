import { test, expect, getBg, getColor, getContrastRatio, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'dark-mode-section', 'rtl-section', 'dark-portal-section', 'table-section',
  ],
});

// Runs on both pipelines: the dark block must work as raw tokens.css and as compiled by Tailwind.

// ── Helpers (single-spec) ─────────────────────────────────────────────────────

/** Dark page, neutral-950: as --color-bg-primary in the dark block of tokens.css. */
const DARK_BG_PRIMARY = 'oklch(14.5% 0 0)';

/** Dark raised surface, neutral-900: as --color-bg-raised in the dark block of tokens.css. */
const DARK_BG_RAISED = 'oklch(20.5% 0 0)';

/** In OKLCH L (0..1), within 0.006, from the surface the item rests on. */
const DARK_HOVER_STEP = 0.08;
const DARK_PRESSED_STEP = 0.14;
const STEP_TOLERANCE = 0.006;

/** Dark-scheme field surface: the page color, which the text fields paint too. */
const DARK_BG_FORM = DARK_BG_PRIMARY;

/** OKLCH lightness (0..1) of an element's background over those of its ancestors. */
async function shownLightness(locator: Locator): Promise<number> {
  const rgb = await locator.evaluate((el) => {
    const probe = document.createElement('div');
    document.body.appendChild(probe);
    const srgb = (color: string) => {
      probe.style.color = `color(from ${color} srgb r g b / alpha)`;
      const nums = getComputedStyle(probe).color.replace(/^color\(srgb\s*/, '').replace(/[()/]/g, ' ').trim().split(/\s+/).map(Number);
      return [nums[0], nums[1], nums[2], nums.length > 3 ? nums[3] : 1];
    };
    const layers: number[][] = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
      const layer = srgb(getComputedStyle(node).backgroundColor);
      if (layer[3] > 0) layers.push(layer);
      if (layer[3] >= 1) break;
    }
    probe.remove();
    let shown = [1, 1, 1];
    for (const [r, g, b, a] of layers.reverse()) shown = [r * a + shown[0] * (1 - a), g * a + shown[1] * (1 - a), b * a + shown[2] * (1 - a)];
    return shown;
  });
  const [r, g, b] = rgb.map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

/** Dark scrim: as --overlay-bg in the dark block of tokens.css, stronger than the light 50%. */
const DARK_OVERLAY_BG = 'oklch(0 0 0 / 70%)';

/** data-theme="dark" on <html>, the way the docs name first. Each test has a fresh page, so it never leaks. */
async function enableHtmlDark(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.dataset.theme = 'dark';
  });
}

/** A probe element takes the expected color, so both values go through the same engine serialization. */
async function rendersAs(
  locator: Locator,
  property: 'background-color' | 'color',
  expectedCss: string,
): Promise<boolean> {
  return locator.evaluate((el, arg) => {
    const probe = document.createElement('div');
    probe.style.setProperty(arg.property, arg.expectedCss);
    document.body.appendChild(probe);
    const expected = getComputedStyle(probe).getPropertyValue(arg.property);
    probe.remove();
    return getComputedStyle(el).getPropertyValue(arg.property) === expected;
  }, { property, expectedCss });
}

// ── Tests ────────────────────────────────────────────────────────────────────

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="dark-mode-section"]');
});

// Token flip: dark-section colors differ from light and match dark tokens

test.describe('Dark mode token flip', () => {
  test('primary outline Button background flips and matches the dark raised token', async ({ page }) => {
    const lightButton = page.locator('[data-testid="dm-light-button-primary"]');
    const darkButton = page.locator('[data-testid="dm-dark-button-primary"]');

    const lightBg = await getBg(lightButton);
    const darkBg = await getBg(darkButton);

    expect(darkBg).not.toBe(lightBg);
    expect(await rendersAs(darkButton, 'background-color', DARK_BG_RAISED)).toBe(true);
  });

  test('primary Card surface paints the dark raised surface (gray-900)', async ({ page }) => {
    const lightSurface = page.locator('[data-testid="dm-light-surface"]');
    const darkSurface = page.locator('[data-testid="dm-dark-surface"]');

    expect(await getBg(darkSurface)).not.toBe(await getBg(lightSurface));
    expect(await rendersAs(darkSurface, 'background-color', DARK_BG_RAISED)).toBe(true);
  });

  test('inherited Text color flips inside the dark surface', async ({ page }) => {
    const lightText = page.locator('[data-testid="dm-light-text"]');
    const darkText = page.locator('[data-testid="dm-dark-text"]');

    expect(await getColor(darkText)).not.toBe(await getColor(lightText));
  });

  test('unchecked Checkbox field flips to the dark form background (not white)', async ({ page }) => {
    const checkbox = page.locator('[data-testid="dm-dark-checkbox"]');

    // bg-(--color-bg-form): white in light, the page color in dark (as a text field paints it)
    expect(await getBg(checkbox)).not.toBe('rgb(255, 255, 255)');
    expect(await rendersAs(checkbox, 'background-color', DARK_BG_FORM)).toBe(true);
  });

  test('error input border + alert icon use the danger token (both flip under dark)', async ({ page }) => {
    const lightInput = page.locator('[data-testid="dm-light-error-input"]');
    const darkInput = page.locator('[data-testid="dm-dark-error-input"]');

    // the error border is border-(--color-border-danger) — frozen red-500 would NOT flip
    const lightBorder = await getStyle(lightInput, 'border-top-color');
    const darkBorder = await getStyle(darkInput, 'border-top-color');
    expect(darkBorder).not.toBe(lightBorder);

    // the alert icon is text-(--vane-danger-ink), the danger text token: token-driven, so it flips too
    const lightIcon = page.locator('.vane-input-wrapper', { has: lightInput }).locator('.vane-input-error-icon');
    const darkIcon = page.locator('.vane-input-wrapper', { has: darkInput }).locator('.vane-input-error-icon');
    expect(await getColor(darkIcon)).not.toBe(await getColor(lightIcon));
  });
});

// Raised surfaces: a Card in the page color looks sunken on a gray panel in the dark scheme

test.describe('Raised surfaces in the dark scheme', () => {
  test('a Card and an outline Button sit one step above the page; a Section keeps the page color', async ({ page }) => {
    const section = page.locator('[data-testid="dm-dark-page-section"]');
    expect(await rendersAs(section, 'background-color', DARK_BG_PRIMARY)).toBe(true);
    expect(await rendersAs(page.locator('[data-testid="dm-dark-page-card"]'), 'background-color', DARK_BG_RAISED)).toBe(true);
    expect(await rendersAs(page.locator('[data-testid="dm-dark-page-button"]'), 'background-color', DARK_BG_RAISED)).toBe(true);
    // fields stay on the form color, the page color
    expect(await rendersAs(page.locator('[data-testid="dm-dark-input"]'), 'background-color', DARK_BG_PRIMARY)).toBe(true);
  });

  test('the light scheme keeps raised surfaces white', async ({ page }) => {
    expect(await getBg(page.locator('[data-testid="dm-light-surface"]'))).toBe('rgb(255, 255, 255)');
    expect(await getBg(page.locator('[data-testid="dm-light-button-primary"]'))).toBe('rgb(255, 255, 255)');
    expect(await getBg(page.locator('[data-testid="dm-light-island-surface"]'))).toBe('rgb(255, 255, 255)');
  });

  test('a scoped --color-bg-primary still reaches Cards and Buttons in the light scheme', async ({ page }) => {
    // light leaves --color-bg-raised unset; poll, because a Button transitions its background
    await page.locator('[data-testid="dm-light"]').evaluate(el => el.style.setProperty('--color-bg-primary', 'rgb(1, 2, 3)'));
    await expect.poll(() => getBg(page.locator('[data-testid="dm-light-surface"]'))).toBe('rgb(1, 2, 3)');
    await expect.poll(() => getBg(page.locator('[data-testid="dm-light-button-primary"]'))).toBe('rgb(1, 2, 3)');
  });

  test('an outline Button steps lighter on hover and again on press', async ({ page }) => {
    const button = page.locator('[data-testid="dm-dark-page-button"]');
    const rest = await shownLightness(button);
    await button.hover();
    await expect.poll(async () => Math.abs(await shownLightness(button) - (rest + DARK_HOVER_STEP))).toBeLessThanOrEqual(STEP_TOLERANCE);
    await page.mouse.down();
    await expect.poll(async () => Math.abs(await shownLightness(button) - (rest + DARK_PRESSED_STEP))).toBeLessThanOrEqual(STEP_TOLERANCE);
    await page.mouse.up();
  });

  test('a ghost Button hover shows on a raised Card', async ({ page }) => {
    const card = page.locator('[data-testid="dm-dark-page-card"]');
    const ghost = page.locator('[data-testid="dm-dark-page-ghost"]');
    const rest = await shownLightness(card);
    await ghost.hover();
    await expect.poll(async () => Math.abs(await shownLightness(ghost) - (rest + DARK_HOVER_STEP))).toBeLessThanOrEqual(STEP_TOLERANCE);
    expect(await getBg(ghost)).not.toBe(await getBg(card));
  });
});

// Inherit mode: a bare Text in div[data-theme="dark"] must take its color from the dark tokens

test.describe('Inherit-mode re-resolution at the theme boundary', () => {
  test('bare Text in a dark subtree does NOT keep the light root-resolved color', async ({ page }) => {
    const lightBare = page.locator('[data-testid="dm-light-bare-text"]');
    const darkBare = page.locator('[data-testid="dm-dark-bare-text"]');

    expect(await getColor(darkBare)).not.toBe(await getColor(lightBare));
  });

  test('bare Text in a dark subtree is light-on-dark readable', async ({ page }) => {
    const darkBare = page.locator('[data-testid="dm-dark-bare-text"]');
    const darkSurface = page.locator('[data-testid="dm-dark-surface"]');

    // Text color vs the dark page surface (gray-950): AA normal text
    const ratio = await getContrastRatio(darkBare, darkSurface);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
});

// Contrast in the dark scheme: filled text at 4.5:1, outline text at 3:1

const WCAG_AA_TEXT = 4.5;
const WCAG_AA_LARGE_TEXT = 3;
const appearances = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

test.describe('Dark filled text contrast (WCAG)', () => {
  for (const appearance of appearances) {
    test(`${appearance} filled: text has at least 4.5:1 contrast against dark background`, async ({ page }) => {
      const card = page.locator(`[data-testid="dm-contrast-filled-${appearance}"]`);
      const text = page.locator(`[data-testid="dm-contrast-filled-text-${appearance}"]`);

      const ratio = await getContrastRatio(text, card);

      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    });
  }
});

test.describe('Dark outline text contrast (WCAG)', () => {
  for (const appearance of appearances) {
    test(`${appearance} outline: text has at least 3:1 contrast against dark background`, async ({ page }) => {
      const card = page.locator(`[data-testid="dm-contrast-outline-${appearance}"]`);
      const text = page.locator(`[data-testid="dm-contrast-outline-text-${appearance}"]`);

      const ratio = await getContrastRatio(text, card);

      expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_LARGE_TEXT);
    });
  }
});

// <html data-theme="dark"> is the only mode that reaches portaled content (Modal, Popup, Overlay)

test.describe('Shadows follow data-theme', () => {
  // Shadow tokens composed once on :root kept the alphas of the page in a subtree of the other scheme.
  const shadow = (page: Page, id: string) => getStyle(page.locator(`[data-testid="${id}"]`), 'box-shadow');

  test('a page without data-theme keeps the light shadow', async ({ page }) => {
    const light = await shadow(page, 'dm-light-shadow');
    expect(light).toContain('0.1)');
    expect(light).toContain('0.06)');
  });

  test('a dark subtree draws the shadow of a dark page', async ({ page }) => {
    const light = await shadow(page, 'dm-light-shadow');
    const subtree = await shadow(page, 'dm-dark-shadow');
    expect(subtree).not.toBe(light);
    await enableHtmlDark(page);
    expect(await shadow(page, 'dm-light-shadow')).toBe(subtree);
  });

  test('a light subtree draws the light shadow, inside a dark wrapper and under a dark page', async ({ page }) => {
    const light = await shadow(page, 'dm-light-shadow');
    expect(await shadow(page, 'dm-light-island-shadow')).toBe(light);
    await enableHtmlDark(page);
    expect(await shadow(page, 'dm-light-shadow')).not.toBe(light);
    expect(await shadow(page, 'dm-light-pin-shadow')).toBe(light);
  });
});

test.describe('html-level dark mode (primary documented mode)', () => {
  test('flipping html re-themes in-flow content outside any data-theme wrapper', async ({ page }) => {
    const surface = page.locator('[data-testid="dm-light-surface"]');
    const text = page.locator('[data-testid="dm-light-text"]');
    const html = page.locator('html');

    const lightBg = await getBg(surface);
    const lightColor = await getColor(text);
    expect(await getStyle(html, 'color-scheme')).not.toBe('dark');

    await enableHtmlDark(page);

    // native controls (scrollbars, form fields) switch scheme...
    expect(await getStyle(html, 'color-scheme')).toBe('dark');
    // and what sits outside any data-theme wrapper takes the dark tokens of :root[data-theme="dark"]
    expect(await getBg(surface)).not.toBe(lightBg);
    expect(await rendersAs(surface, 'background-color', DARK_BG_RAISED)).toBe(true);
    expect(await getColor(text)).not.toBe(lightColor);
  });

  test('portaled Modal content paints the dark raised surface', async ({ page }) => {
    const content = page.locator('[data-testid="dark-portal-modal-content"]');
    const text = page.locator('[data-testid="dark-portal-modal-text"]');

    const lightBg = await getBg(content);
    const lightColor = await getColor(text);

    await enableHtmlDark(page);

    // the modal is in a portal at the end of <body>, which only the attribute on <html> reaches
    expect(await getBg(content)).not.toBe(lightBg);
    expect(await rendersAs(content, 'background-color', DARK_BG_RAISED)).toBe(true);
    expect(await getColor(text)).not.toBe(lightColor);
  });

  test('portaled Menu popup frame and item flip to dark values', async ({ page }) => {
    const popup = page.locator('[data-testid="dark-portal-menu-popup"]');
    const item = page.locator('[data-testid="dark-portal-menu-item"]');

    const lightBg = await getBg(popup);
    const lightColor = await getColor(item);

    await enableHtmlDark(page);

    // a menu's surface reads --color-bg-raised like a Card
    expect(await getBg(popup)).not.toBe(lightBg);
    expect(await rendersAs(popup, 'background-color', DARK_BG_RAISED)).toBe(true);
    expect(await getColor(item)).not.toBe(lightColor);
  });

  test('a menu item hover shows on the raised menu', async ({ page }) => {
    const popup = page.locator('[data-testid="dark-portal-menu-popup"]');
    const item = page.locator('[data-testid="dark-portal-menu-item"]');

    await enableHtmlDark(page);
    // the menu is fixed to its trigger at the end of the page: bring the trigger into view first
    await page.locator('[data-testid="dark-portal-menu-trigger"]').evaluate(el => el.scrollIntoView({ block: 'center' }));

    // The menu follows its trigger a frame after a scroll, so hover again on every read.
    const rest = await shownLightness(popup);
    await expect.poll(async () => {
      await item.hover();
      return Math.abs(await shownLightness(item) - (rest + DARK_HOVER_STEP));
    }).toBeLessThanOrEqual(STEP_TOLERANCE);
    expect(await getBg(item)).not.toBe(await getBg(popup));
  });

  test('open Modal overlay scrim deepens to the dark --overlay-bg', async ({ page }) => {
    const overlay = page.locator('[data-testid="dark-portal-modal-overlay"]');

    const lightScrim = await getBg(overlay);

    await enableHtmlDark(page);

    // a dark modal over a dark page needs a stronger veil: 70% black in place of 50%
    const darkScrim = await getBg(overlay);
    expect(darkScrim).not.toBe(lightScrim);
    expect(await rendersAs(overlay, 'background-color', DARK_OVERLAY_BG)).toBe(true);
  });

  test('data-theme="light" under html-dark is a light island: scheme and tokens go back to light', async ({ page }) => {
    const pin = page.locator('[data-testid="dm-light-pin"]');
    const pinText = page.locator('[data-testid="dm-light-pin-text"]');
    const darkBareText = page.locator('[data-testid="dm-dark-bare-text"]');

    const lightColor = await getColor(pinText);

    await enableHtmlDark(page);

    expect(await getStyle(pin, 'color-scheme')).toBe('light');
    expect(await getColor(pinText)).toBe(lightColor);
    expect(await getColor(pinText)).not.toBe(await getColor(darkBareText));
  });

  test('data-theme="light" inside a dark wrapper paints the light surface', async ({ page }) => {
    const island = page.locator('[data-testid="dm-light-island-surface"]');
    expect(await getBg(island)).toBe(await getBg(page.locator('[data-testid="dm-light-surface"]')));
    expect(await getBg(island)).not.toBe(await getBg(page.locator('[data-testid="dm-dark-surface"]')));
    expect(await getBg(page.locator('[data-testid="dm-light-island-button"]')))
      .toBe(await getBg(page.locator('[data-testid="dm-light-button-primary"]')));
    expect(await getColor(page.locator('[data-testid="dm-light-island-text"]')))
      .toBe(await getColor(page.locator('[data-testid="dm-light-text"]')));
  });

  test('data-theme="light" on html keeps the root tokens', async ({ page }) => {
    const text = page.locator('[data-testid="dm-light-text"]');
    const before = await getColor(text);
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--color-text-primary', 'rgb(1, 2, 3)');
      document.documentElement.dataset.theme = 'light';
    });
    expect(await getColor(text)).not.toBe(before);
    expect(await getColor(text)).toBe('rgb(1, 2, 3)');
  });
});
