import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect, type Page, type Locator } from '@playwright/test';

type FixtureOptions = {
  /** The harness page of the project: `/test.html` (prebuilt CSS) or `/test-tailwind.html`. */
  harnessPage: string;
  /** The fixture sections a spec needs, by name: the `data-testid` of a top-level `<section>` in
   *  e2e/fixtures/test-fixtures.tsx, or the name of a fixture component there
   *  (`FormStateFixtures`). Set it once per spec with `test.use({ sections: [...] })`. Left
   *  unset, the page renders every section, which costs about 3s per test. */
  sections: readonly string[] | undefined;
};

export const test = base.extend<FixtureOptions & { testPage: string }>({
  harnessPage: ['/test.html', { option: true }],
  sections: [undefined, { option: true }],
  /** The URL each spec opens: the project's harness page, limited to the spec's sections. */
  testPage: async ({ harnessPage, sections }, use, testInfo) => {
    await use(sections ? `${harnessPage}?sections=${sections.map(encodeURIComponent).join(',')}` : harnessPage);
    if (sections && testInfo.status !== testInfo.expectedStatus) {
      testInfo.annotations.push({
        type: 'sections',
        description: `This spec renders only these fixture sections: ${sections.join(', ')}. If an element is missing, add the section that holds it to test.use({ sections }).`,
      });
    }
  },
});

// ── Shared helpers ────────────────────────────────────────────────────────────
// Canonical implementations shared across all specs. Import these from
// './base' instead of redefining them per spec file (see
// .claude/rules/e2e-testing.md). Helpers used by only a single spec stay
// local to that spec until a second spec needs them.

/** Get a resolved computed style property from an element */
export async function getStyle(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (el, prop) => getComputedStyle(el).getPropertyValue(prop),
    property,
  );
}

/** Get computed color (resolved to rgb/oklch) */
export async function getColor(locator: Locator): Promise<string> {
  return getStyle(locator, 'color');
}

/** Get computed background-color */
export async function getBg(locator: Locator): Promise<string> {
  return getStyle(locator, 'background-color');
}

/** Get computed border-color (shorthand serialization — all four sides) */
export async function getBorderColor(locator: Locator): Promise<string> {
  return getStyle(locator, 'border-color');
}

/** Get computed border-top-color (longhand — use when sides may differ) */
export async function getBorderTopColor(locator: Locator): Promise<string> {
  return getStyle(locator, 'border-top-color');
}

/** Get computed font-size in px */
export async function getFontSize(locator: Locator): Promise<number> {
  const fs = await getStyle(locator, 'font-size');
  return parseFloat(fs);
}

/** Get the first SVG's computed width in px inside a locator */
export async function getSvgWidth(locator: Locator): Promise<number> {
  return locator.locator('svg').first().evaluate(
    (el) => parseFloat(getComputedStyle(el).getPropertyValue('width')),
  );
}

/** Compute WCAG contrast ratio between two elements in the browser.
 *  fg contributes its computed `color`, bg its computed `background-color`.
 *  Uses a canvas to resolve any color format (oklch, rgb, etc.) to sRGB,
 *  then applies the WCAG relative-luminance formula (0.03928 linearization
 *  threshold). Shared by filled-contrast.spec.ts and dark-mode.spec.ts. */
export async function getContrastRatio(fgLocator: Locator, bgLocator: Locator): Promise<number> {
  return bgLocator.evaluate((bgEl, fgSelector) => {
    const fgEl = document.querySelector(fgSelector) as HTMLElement;
    if (!fgEl) throw new Error(`Element not found: ${fgSelector}`);

    const fgColor = getComputedStyle(fgEl).color;
    const bgColor = getComputedStyle(bgEl).backgroundColor;

    // Use a canvas to convert any CSS color to sRGB values
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;

    function toRgb(color: string): [number, number, number] {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b];
    }

    function luminance([r, g, b]: [number, number, number]): number {
      const srgb = [r, g, b].map(c => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
    }

    const lFg = luminance(toRgb(fgColor));
    const lBg = luminance(toRgb(bgColor));
    const lighter = Math.max(lFg, lBg);
    const darker = Math.min(lFg, lBg);
    return (lighter + 0.05) / (darker + 0.05);
  }, `[data-testid="${await fgLocator.getAttribute('data-testid')}"]`);
}

/** Fully-transparent background-color serialization */
export const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** Check if a color string is "visible" (not transparent, not zero-alpha) */
export function isVisibleColor(color: string): boolean {
  if (color === 'transparent' || color === TRANSPARENT) return false;
  // Check for rgba with 0 alpha
  const rgbaMatch = color.match(/rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)/);
  if (rgbaMatch && parseFloat(rgbaMatch[1]) === 0) return false;
  return true;
}

/** The selected surface of a SegmentedControl segment (its `<label>`): with anchor positioning the
 *  control draws it as its sliding ::before on the segment that is its anchor, and the segment's own
 *  background is transparent; otherwise (no support, or a segment the indicator does not draw) the
 *  segment paints it itself. Returns the colors and corners of whichever draws it. */
export async function getSegmentSurface(segment: Locator): Promise<{ bg: string; shadow: string; radius: string; indicator: boolean }> {
  return segment.evaluate(el => {
    const indicator = getComputedStyle(el).getPropertyValue('anchor-name').trim() === '--vane-segment';
    const style = indicator ? getComputedStyle(el.parentElement!, '::before') : getComputedStyle(el);
    return { bg: style.backgroundColor, shadow: style.boxShadow, radius: style.borderTopLeftRadius, indicator };
  });
}

/** Scrolls a control into view and returns the middle of its box, where a person points at it.
 *  Fixtures sit below the first viewport, and a pointer moved to a point past the viewport's edge
 *  hovers nothing (so every check made under it passes): the point is checked to be on screen. */
export async function middleOnScreen(page: Page, control: Locator): Promise<{ x: number; y: number }> {
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error('control has no box');
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const view = page.viewportSize()!;
  expect(point.x >= 0 && point.x < view.width && point.y >= 0 && point.y < view.height, 'the point under the pointer is on screen').toBe(true);
  return point;
}
