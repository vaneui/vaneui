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

/** For every selected segment whose radio `selector` matches (a `data-testid` ending in `-on`, with
 *  a segment that is not selected in the same control whose radio's id ends in `-off`): the best
 *  contrast (two decimals) of what draws the selected surface (its background, a border, a crisp
 *  box-shadow layer of 1px at least) against the segment that is not selected, each composited
 *  over the control and every background under it (the track; for a ghost control, which has no
 *  track, the surface around it). The surface is the control's sliding ::before where the segment
 *  is its anchor (as getSegmentSurface), else the segment's own `<label>`; so the read is the same
 *  with and without anchor positioning, and it depends on computed colors only. A color the canvas
 *  cannot read fails the call rather than reading as transparent. Keyed by the radio's id without
 *  `-on`. Shared by status-marks.spec.ts and warning-segments.spec.ts. */
export async function segmentContrast(page: Page, selector: string): Promise<Record<string, number>> {
  return page.evaluate((selector) => {
    type Rgba = [number, number, number, number];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const UNSET = '#010203';
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = UNSET;
      ctx.fillStyle = color;
      if (ctx.fillStyle === UNSET && !/^(#010203|rgba?\(1, 2, 3[,)])/i.test(color)) throw new Error(`the canvas cannot read the color "${color}"`);
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const groundOf = (el: Element | null) => {
      const chain: Element[] = [];
      for (let n = el; n; n = n.parentElement) chain.unshift(n);
      return chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
    };
    const COLOR = /(?:rgba?|oklch|oklab|lab|lch|color|hsla?)\([^()]*\)/g;
    const edges = (s: CSSStyleDeclaration) => {
      const out: string[] = [];
      for (const side of ['top', 'right', 'bottom', 'left']) {
        if (parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0 && !['none', 'hidden'].includes(s.getPropertyValue(`border-${side}-style`))) out.push(s.getPropertyValue(`border-${side}-color`));
      }
      if (s.boxShadow !== 'none') {
        for (const layer of s.boxShadow.split(/,(?![^()]*\))/)) {
          const color = layer.match(COLOR)?.[0];
          const [x = 0, y = 0, , spread = 0] = layer.replace(COLOR, '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
          if (color && (Math.abs(x) >= 1 || Math.abs(y) >= 1 || spread >= 1)) out.push(color);
        }
      }
      return out;
    };
    const out: Record<string, number> = {};
    for (const on of Array.from(document.querySelectorAll<HTMLInputElement>(selector))) {
      const control = on.closest('.vane-segmented-control')!;
      const onLabel = on.closest('label')!;
      const off = control.querySelector('input[data-testid$="-off"]')!.closest('label')!;
      const track = groundOf(control);
      const sliding = getComputedStyle(onLabel).getPropertyValue('anchor-name').trim() === '--vane-segment';
      const s = sliding ? getComputedStyle(control, '::before') : getComputedStyle(onLabel);
      const beside = over(toRgba(getComputedStyle(off).backgroundColor), track);
      const paints = [s.backgroundColor, ...edges(s)].map(toRgba).filter(c => c[3] > 0).map(c => over(c, track));
      out[on.dataset.testid!.replace(/-on$/, '')] = Math.round(Math.max(1, ...paints.map(p => contrast(p, beside))) * 100) / 100;
    }
    return out;
  }, selector);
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

/** In the page: the stylesheets as an engine without overflow-clip-margin reads them. Each
 *  @supports block that asks for the property applies as it would there (the property taken as
 *  unsupported, the rest of the condition asked of the engine): it is dropped, or its rules apply
 *  unconditionally where the condition then holds (a `not (overflow-clip-margin: ...)` fallback).
 *  A declaration of the property outside such a block is dropped, as such an engine drops it when
 *  it parses. Returns false, changing nothing, in an engine that has no overflow-clip-margin.
 *  Run it with `page.evaluate(withoutClipMargin)`; the truncated and clamped text rules in
 *  rules.css take one path with the property and another without it (phone-widths.spec.ts,
 *  focus-ring-clip.spec.ts). */
export function withoutClipMargin(): boolean {
  if (!CSS.supports('overflow-clip-margin', '1px')) return false;
  type Parent = CSSStyleSheet | CSSGroupingRule;
  const visit = (parent: Parent) => {
    const rules = parent.cssRules;
    for (let i = rules.length - 1; i >= 0; i--) {
      const rule = rules[i];
      if (rule instanceof CSSSupportsRule && /overflow-clip-margin/i.test(rule.conditionText)) {
        const condition = rule.conditionText.replace(/\(\s*overflow-clip-margin\s*:[^()]*\)/gi, '(vane-unsupported-property: 1)');
        const inner = Array.from(rule.cssRules).map(r => r.cssText).join('\n');
        parent.deleteRule(i);
        if (CSS.supports(condition)) {
          parent.insertRule(`@media all { ${inner} }`, i);
          visit(parent.cssRules[i] as CSSGroupingRule);
        }
        continue;
      }
      if (rule instanceof CSSStyleRule && rule.style.getPropertyValue('overflow-clip-margin')) rule.style.removeProperty('overflow-clip-margin');
      if ('cssRules' in rule) visit(rule as CSSGroupingRule);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) visit(sheet);
  return true;
}
