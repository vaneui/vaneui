import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect, type Page, type Locator } from '@playwright/test';

type FixtureOptions = {
  /** The harness page of the project: `/test.html` (prebuilt CSS) or `/test-tailwind.html`. */
  harnessPage: string;
  /** By `data-testid` or fixture component. Left unset, the page renders them all, about 3s per test. */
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

// Shared helpers: import these instead of writing them again. A helper of one spec stays in that spec.

/** Ends the running transitions and animations, so a read sees where they lead. Scroll-driven ones go on. */
export async function endAnimations(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      const isEndless = animation.effect?.getComputedTiming().endTime === Infinity;
      const followsTime = animation.timeline === document.timeline;
      if (followsTime && !isEndless) animation.finish();
    }
  });
}

/** Waits until an open popup is placed and drawn at its full size. */
export async function popupsSettled(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await endAnimations(page);
  await page.waitForTimeout(50);
}

/** Waits for the focus an opening popup or dialog takes a frame later: a key or a scroll before that is lost. */
export async function waitForFocusIn(surface: Locator): Promise<void> {
  const element = await surface.elementHandle();
  await surface.page().waitForFunction((el) => !!el?.contains(document.activeElement), element);
}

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

/** WCAG contrast of fg's `color` on bg's `background-color`, read through a canvas in any color format. */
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

/** With anchor positioning the control's ::before draws the selected surface, else the segment itself. */
export async function getSegmentSurface(segment: Locator): Promise<{ bg: string; shadow: string; radius: string; indicator: boolean }> {
  return segment.evaluate(el => {
    const indicator = getComputedStyle(el).getPropertyValue('anchor-name').trim() === '--vane-segment';
    const style = indicator ? getComputedStyle(el.parentElement!, '::before') : getComputedStyle(el);
    return { bg: style.backgroundColor, shadow: style.boxShadow, radius: style.borderTopLeftRadius, indicator };
  });
}

/** The best contrast of each selected segment (`-on`) with one that is not (`-off`), with or without anchors. */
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

/** A pointer moved past the viewport's edge hovers nothing, so every check under it would pass. */
export async function middleOnScreen(page: Page, control: Locator): Promise<{ x: number; y: number }> {
  await control.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error('control has no box');
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const view = page.viewportSize()!;
  expect(point.x >= 0 && point.x < view.width && point.y >= 0 && point.y < view.height, 'the point under the pointer is on screen').toBe(true);
  return point;
}

/**
 * In the page: rewrites the stylesheets as an engine without overflow-clip-margin reads them.
 * @returns false when this engine is one already
 */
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
