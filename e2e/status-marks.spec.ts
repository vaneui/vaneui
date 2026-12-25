import { test, expect, type Page } from './base';
import { MARK_APPEARANCES, MARK_FILLS, MARK_SCHEMES, MARK_SURFACES, MARK_VARIANTS, NAV_INDICATORS } from './fixtures/mark-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['StatusMarkFixtures'] });

// A mark that shows a status or a state by its paint alone reaches 3:1 against what it sits on
// (WCAG 1.4.11), on the light page, a light Card, the dark page and a dark Card, in every
// appearance and variant (fixtures/mark-fixtures.tsx). A mark shows by its fill or by an edge
// around it (a border, an outline, a ring), whichever stands out more, as the checked toggles do
// (checked-toggle-contrast.spec.ts).
//
// - A dot-only Badge (`<Badge warning filled dot aria-label="Pending" />`) has nothing else that
//   shows its status. Its amber warning fill read 1.45:1 on the white page (5.03:1 in 1.17.0, when
//   warning was orange). In a filled Card its dot is held to 3:1 against that fill too: a filled dot
//   of the fill's own appearance was the fill's color (1.0:1), and an outline dot (its text color)
//   1.06 to 2.97:1 on most fills, where the toggles on a fill draw their edge in the fill's text.
// - The dot before a Badge's text is drawn in the text color, on the Badge's own background.
// - An outline or ghost Spinner is a ring in its text color. A filled one is the text color of a
//   fill of its appearance, for a Spinner placed on such a fill, as filled typography is: on the
//   page it is that light color on purpose (the catalogue leaves filled typography out the same way).
// - An active NavLink's indicator (the bar of a squircle item, the edge of a sharp one) marks the
//   current page in the accent mark color, on the item's own surface. On a filled item that is the
//   fill: 1.1 to 2.74:1 (the accent mark on an accent fill 1.39:1).
//
// The rest of the family is checked elsewhere or is no status mark:
// - checked Checkbox, Radio and Switch: checked-toggle-contrast.spec.ts (the four surfaces and every
//   fill); Progress: the same spec, "Progress on every surface" (the four surfaces and every fill).
// - a Divider with an appearance separates content and shows no state; a Skeleton is decoration
//   (aria-hidden, `inert`) whose wait is announced by `aria-busy` and a status text: neither
//   identifies a component or its state, so 1.4.11 asks nothing of them.
// - the selected segment of a SegmentedControl shows its state by its surface alone, and reads
//   1.23 to 2.88:1 against the segment that is not selected (its fill or its shadow edge, whichever
//   stands out more) in most looks: pinned below (KNOWN_SEGMENT), waiting on a decision about the
//   selected segment's look.

const MIN = 3;
type Rgba = [number, number, number, number];

/** Runs in the page: for every element `selector` matches, the best contrast (two decimals) of the
 *  colors it paints (its background, a gradient in its background image, the color of a border, an
 *  outline or a crisp box-shadow layer, on the element or on `pseudo`) against `ground`: the
 *  backgrounds under the element, composited (`own`: the element's own background too). */
async function markContrast(page: Page, selector: string, opts: { pseudo?: string; own?: boolean; exceptBackground?: boolean } = {}) {
  return page.evaluate(({ selector, pseudo, own, exceptBackground }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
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
    /** The layers of a box-shadow that draw an edge: a spread or an offset of 1px at least. */
    const shadowColors = (value: string) => {
      if (value === 'none') return [];
      const layers = value.split(/,(?![^()]*\))/);
      return layers.flatMap(layer => {
        const color = layer.match(COLOR)?.[0];
        const lengths = layer.replace(COLOR, '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
        const [x = 0, y = 0, , spread = 0] = lengths;
        return color && (Math.abs(x) >= 1 || Math.abs(y) >= 1 || spread >= 1) ? [color] : [];
      });
    };
    const out: Record<string, number> = {};
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      const s = getComputedStyle(el, pseudo ?? null);
      const ground = own ? over(toRgba(getComputedStyle(el).backgroundColor), groundOf(el.parentElement)) : groundOf(el.parentElement);
      const colors: string[] = [];
      if (!exceptBackground) colors.push(s.backgroundColor);
      colors.push(...(s.backgroundImage.match(COLOR) ?? []));
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        const style = s.getPropertyValue(`border-${side.toLowerCase()}-style`);
        if (parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0 && style !== 'none' && style !== 'hidden') colors.push(s.getPropertyValue(`border-${side.toLowerCase()}-color`));
      }
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) colors.push(s.outlineColor);
      colors.push(...shadowColors(s.boxShadow));
      const paints = colors.map(toRgba).filter(c => c[3] > 0).map(c => over(c, ground));
      out[el.dataset.testid!] = paints.length ? Math.round(Math.max(...paints.map(p => contrast(p, ground))) * 100) / 100 : 1;
    }
    return out;
  }, { selector, ...opts });
}

/** The ids of `kind` on a surface, in every appearance and variant (or the variants given). */
const idsOf = (kind: string, surface: string, variants: readonly string[] = MARK_VARIANTS) =>
  variants.flatMap(v => MARK_APPEARANCES.map(a => `mark-${surface}-${kind}-${v}-${a}`));

function low(measured: Record<string, number>, ids: string[], min = MIN) {
  const missing = ids.filter(id => measured[id] === undefined);
  return [...missing.map(id => `${id}: not drawn`), ...ids.filter(id => measured[id] < min).map(id => `${id}: ${measured[id]}:1`)];
}

const SURFACE_NAME: Record<string, string> = {
  'light-page': 'the light page', 'light-card': 'a light Card', 'dark-page': 'the dark page', 'dark-card': 'a dark Card',
};

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="mark-surface-dark-fill-info"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
});

test.describe('a dot-only Badge', () => {
  for (const surface of MARK_SURFACES) {
    test(`its dot shows at 3:1 on ${SURFACE_NAME[surface]}, in every appearance and variant`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${surface}-dot-"]`);
      expect(low(measured, idsOf('dot', surface))).toEqual([]);
    });
  }

  for (const scheme of MARK_SCHEMES) {
    test(`its dot shows at 3:1 on a filled Card of every appearance, in every appearance and variant (${scheme})`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${scheme}-fill-"][data-testid*="-dot-"]`);
      expect(low(measured, MARK_FILLS.flatMap(fill => idsOf('dot', `${scheme}-fill-${fill}`)))).toEqual([]);
    });
  }
});

test.describe('the dot before a Badge\'s text', () => {
  for (const scheme of MARK_SCHEMES) {
    test(`shows at 3:1 on the Badge, on the page, a Card and every fill (${scheme})`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${scheme}-"][data-testid*="-lead-"]`, { pseudo: '::before', own: true });
      const surfaces = [`${scheme}-page`, `${scheme}-card`, ...MARK_FILLS.map(f => `${scheme}-fill-${f}`)];
      expect(low(measured, surfaces.flatMap(s => idsOf('lead', s)))).toEqual([]);
    });
  }
});

test.describe('a Spinner', () => {
  for (const surface of MARK_SURFACES) {
    test(`an outline or ghost one shows at 3:1 on ${SURFACE_NAME[surface]}, in every appearance`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${surface}-spinner-"]`);
      expect(low(measured, idsOf('spinner', surface, ['outline', 'ghost']))).toEqual([]);
    });
  }
});

test.describe('an active NavLink\'s indicator', () => {
  for (const surface of MARK_SURFACES) {
    test(`shows at 3:1 on the item, on ${SURFACE_NAME[surface]}, in every appearance and variant, squircle and sharp`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${surface}-nav-"]`, { own: true, exceptBackground: true });
      expect(low(measured, NAV_INDICATORS.flatMap(kind => idsOf(`nav-${kind}`, surface)))).toEqual([]);
    });
  }
});

// ── known and open ───────────────────────────────────────────────────────────────────────────────
/** The selected segment of a SegmentedControl against the segment next to it that is not selected,
 *  per surface and look (`<variant>-<appearance>`, `_`: the default appearance), measured 2026-12-25
 *  on 1f9c88f6: the best of the selected surface's fill and its edges (a border, a crisp shadow)
 *  against the other segment. The selected surface (the control's sliding ::before where anchor
 *  positioning is supported) is the only thing that shows which segment is on. Waiting on a
 *  decision about the selected segment's look (an edge, a stronger surface), which changes every
 *  SegmentedControl and is no part of the status-dot fix. A look not listed reads 3:1 or more. The
 *  gap may shrink, never grow: a reading below its pin fails, and so does a pin that now reads 3:1. */
const KNOWN_SEGMENT: Record<string, Record<string, number>> = {
  'light-page': { 'outline-_': 1.26, 'outline-primary': 1.26, 'outline-accent': 1.66, 'outline-secondary': 1.26, 'outline-tertiary': 1.26, 'outline-success': 1.4, 'outline-danger': 1.76, 'outline-warning': 1.33, 'outline-info': 1.32, 'ghost-_': 1.27, 'ghost-primary': 1.27, 'ghost-accent': 1.26, 'ghost-secondary': 1.27, 'ghost-tertiary': 1.27, 'ghost-success': 1.23, 'ghost-danger': 1.29, 'ghost-warning': 1.26, 'ghost-info': 1.24, 'filled-warning': 1.33 },
  'light-card': { 'outline-_': 1.26, 'outline-primary': 1.26, 'outline-accent': 1.66, 'outline-secondary': 1.26, 'outline-tertiary': 1.26, 'outline-success': 1.4, 'outline-danger': 1.76, 'outline-warning': 1.33, 'outline-info': 1.32, 'ghost-_': 1.27, 'ghost-primary': 1.27, 'ghost-accent': 1.26, 'ghost-secondary': 1.27, 'ghost-tertiary': 1.27, 'ghost-success': 1.23, 'ghost-danger': 1.29, 'ghost-warning': 1.26, 'ghost-info': 1.24, 'filled-warning': 1.33 },
  'dark-page': { 'outline-_': 1.44, 'outline-primary': 1.44, 'outline-accent': 2.22, 'outline-secondary': 1.31, 'outline-tertiary': 1.23, 'outline-success': 2.82, 'outline-danger': 2.36, 'outline-info': 2.87, 'ghost-_': 1.38, 'ghost-primary': 1.38, 'ghost-accent': 1.35, 'ghost-secondary': 1.38, 'ghost-tertiary': 1.38, 'ghost-success': 1.41, 'ghost-danger': 1.32, 'ghost-warning': 1.36, 'ghost-info': 1.4, 'filled-accent': 2.88, 'filled-secondary': 2.56, 'filled-success': 2.82, 'filled-info': 2.87 },
  'dark-card': { 'outline-_': 1.44, 'outline-primary': 1.44, 'outline-accent': 2.22, 'outline-secondary': 1.31, 'outline-tertiary': 1.23, 'outline-success': 2.82, 'outline-danger': 2.36, 'outline-info': 2.87, 'ghost-_': 1.55, 'ghost-primary': 1.55, 'ghost-accent': 1.52, 'ghost-secondary': 1.55, 'ghost-tertiary': 1.55, 'ghost-success': 1.62, 'ghost-danger': 1.48, 'ghost-warning': 1.51, 'ghost-info': 1.57, 'filled-accent': 2.88, 'filled-secondary': 2.56, 'filled-success': 2.82, 'filled-info': 2.87 },
};

test.describe('the selected segment of a SegmentedControl', () => {
  test('stands apart from the segment that is not selected no less than measured, on the four surfaces (known gap)', async ({ page }) => {
    const measured = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const toRgba = (color: string): Rgba => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = 'rgba(0, 0, 0, 0)';
        ctx.fillStyle = color;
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
      for (const on of Array.from(document.querySelectorAll<HTMLInputElement>('input[data-testid^="mark-"][data-testid$="-on"]'))) {
        const control = on.closest('.vane-segmented-control')!;
        const onLabel = on.closest('label')!;
        const off = control.querySelector('input[data-testid$="-off"]')!.closest('label')!;
        const track = groundOf(control);
        const slide = getComputedStyle(control, '::before');
        const sliding = slide.content !== 'none' && toRgba(slide.backgroundColor)[3] > 0;
        const s = sliding ? slide : getComputedStyle(onLabel);
        const beside = over(toRgba(getComputedStyle(off).backgroundColor), track);
        const paints = [s.backgroundColor, ...edges(s)].map(toRgba).filter(c => c[3] > 0).map(c => over(c, track));
        out[on.dataset.testid!.replace(/-on$/, '')] = Math.round(Math.max(1, ...paints.map(p => contrast(p, beside))) * 100) / 100;
      }
      return out;
    });
    const problems: string[] = [];
    for (const surface of MARK_SURFACES) {
      const pins = KNOWN_SEGMENT[surface] ?? {};
      for (const variant of MARK_VARIANTS) {
        for (const appearance of MARK_APPEARANCES) {
          const look = `${variant}-${appearance}`;
          const r = measured[`mark-${surface}-seg-${look}`];
          const pin = pins[look];
          if (r === undefined) problems.push(`${surface} ${look}: not drawn`);
          else if (r < (pin ?? MIN)) problems.push(`${surface} ${look}: ${r}:1${pin ? `, known at ${pin}:1` : ''}`);
          else if (pin && r >= MIN) problems.push(`${surface} ${look}: ${r}:1 now, take the pin of ${pin}:1 out`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
