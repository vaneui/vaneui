import { test, expect, type Page } from './base';
import { CURRENT_KINDS, MARK_APPEARANCES, MARK_FILLS, MARK_SCHEMES, MARK_SURFACES, MARK_VARIANTS, NAV_INDICATORS } from './fixtures/mark-fixtures';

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
//   fill: 1.1 to 2.74:1 (the accent mark on an accent fill 1.39:1), so a filled item's mark is its
//   text color. On a fill an outline or ghost item's mark is the fill's text color, and the rail of
//   a sharp indicatorStart item the line a Divider draws on that fill.
// - The current, selected or open item of a filled NavLink or MenuItem shows its state by its fill,
//   and a filled SegmentedControl's selected segment by its surface: in warning, an amber that
//   reads 1.33 to 1.93:1 on the light page, so it takes an edge there and on a fill, as the toggles.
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
//   selected segment's look. The current tint of an outline NavLink or MenuItem (1.12 to 1.62:1) and
//   the current fill of the other appearances in the dark scheme are older gaps, pinned below.
// - other states that a fill or tint could carry, looked at for the amber: an open Button or
//   IconButton (`aria-expanded`) moves its own fill one hover step in every appearance, a step and
//   not the fill against the page, and the open menu shows too; a pressed toggle (`aria-pressed`)
//   and a checked MenuItem (`aria-checked`) paint nothing of their own on screen (forced colors
//   aside); the selected option of the open Select list shows the browser's check mark, not a fill; an open
//   Accordion item turns its chevron and shows its content.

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
      if (pseudo && s.content === 'none') { out[el.dataset.testid!] = 1; continue; }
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

/** The best of what a current, selected or open item paints to show it (CURRENT_KINDS): its own
 *  background and edges, or the pill a `glide` Col paints under it (the link's ::before, where the
 *  link's own tint is cleared), against the backgrounds under it. */
async function currentContrast(page: Page, selector: string) {
  const [own, pill] = [await markContrast(page, selector), await markContrast(page, selector, { pseudo: '::before' })];
  return Object.fromEntries(Object.entries(own).map(([id, r]) => [id, Math.max(r, pill[id] ?? 1)]));
}

/** What a kind of CURRENT_KINDS paints: a current item (and the glide pill resting on it) the
 *  pressed step of its look, a selected or open one the hover step. */
const stateOf = (kind: string) => (/current|glide/.test(kind) ? 'current' : 'selected');

/** The readings of the current items of `variant` on `surface` below 3:1 and below their pin
 *  (`<state>-<appearance>`, stateOf), and the pins that now read 3:1. */
function currentProblems(measured: Record<string, number>, surface: string, variant: string, pins: Record<string, number> = {}, appearances: readonly string[] = MARK_APPEARANCES) {
  const problems: string[] = [];
  for (const kind of CURRENT_KINDS) {
    for (const appearance of appearances) {
      const id = `mark-${surface}-cur-${kind}-${variant}-${appearance}`;
      const r = measured[id];
      const pin = pins[`${stateOf(kind)}-${appearance}`];
      if (r === undefined) problems.push(`${id}: not drawn`);
      else if (r < (pin ?? MIN)) problems.push(`${id}: ${r}:1${pin ? `, known at ${pin}:1` : ''}`);
      else if (pin && r >= MIN) problems.push(`${id}: ${r}:1 now, take the pin of ${pin}:1 out`);
    }
  }
  return problems;
}

/** The current item of a filled NavLink or MenuItem in the dark scheme, in the appearances where
 *  its fill (a step darker than the fill, for the current page) reads under 3:1 on the dark page
 *  and a dark Card: measured 2026-12-25 on a7889ef4, the same or lower with the 1.16.1 stylesheet
 *  (the dark danger fill was darker then). No part of the warning fix (the round leaves every other
 *  appearance's current item as it is). The gap may shrink, never grow. */
const KNOWN_CURRENT_FILL: Record<string, Record<string, number>> = {
  'dark-page': { 'current-accent': 2.09, 'selected-accent': 2.64, 'current-secondary': 1.85, 'selected-secondary': 2.38, 'current-tertiary': 2.31, 'selected-tertiary': 2.96, 'current-success': 2, 'selected-success': 2.6, 'current-danger': 2.35, 'current-info': 2.04, 'selected-info': 2.67 },
  'dark-card': { 'current-accent': 1.89, 'selected-accent': 2.39, 'current-secondary': 1.68, 'selected-secondary': 2.15, 'current-tertiary': 2.09, 'selected-tertiary': 2.68, 'current-success': 1.81, 'selected-success': 2.36, 'current-danger': 2.13, 'selected-danger': 2.73, 'current-info': 1.85, 'selected-info': 2.41 },
};

/** The current tint of an outline NavLink or MenuItem: its pressed step (current) or its hover step
 *  (selected, open) against the surface, measured 2026-12-25 on a7889ef4 and the same with the
 *  1.16.1 stylesheet. A known older gap, not this round's: the tint and the weight are the cue
 *  there, and `indicatorStart` / `indicatorBottom` give a stronger one. The gap may shrink, never
 *  grow. */
const TINT_LIGHT = {
  'current-_': 1.27, 'current-primary': 1.27, 'current-accent': 1.26, 'current-secondary': 1.27, 'current-tertiary': 1.27, 'current-success': 1.23, 'current-danger': 1.29, 'current-warning': 1.26, 'current-info': 1.24,
  'selected-_': 1.14, 'selected-primary': 1.14, 'selected-accent': 1.14, 'selected-secondary': 1.14, 'selected-tertiary': 1.14, 'selected-success': 1.12, 'selected-danger': 1.15, 'selected-warning': 1.13, 'selected-info': 1.12,
};
const KNOWN_CURRENT_TINT: Record<string, Record<string, number>> = {
  'light-page': TINT_LIGHT,
  'light-card': TINT_LIGHT,
  'dark-page': {
    'current-_': 1.38, 'current-primary': 1.38, 'current-accent': 1.35, 'current-secondary': 1.38, 'current-tertiary': 1.38, 'current-success': 1.41, 'current-danger': 1.32, 'current-warning': 1.36, 'current-info': 1.4,
    'selected-_': 1.16, 'selected-primary': 1.16, 'selected-accent': 1.14, 'selected-secondary': 1.16, 'selected-tertiary': 1.16, 'selected-success': 1.17, 'selected-danger': 1.13, 'selected-warning': 1.15, 'selected-info': 1.16,
  },
  'dark-card': {
    'current-_': 1.55, 'current-primary': 1.55, 'current-accent': 1.52, 'current-secondary': 1.55, 'current-tertiary': 1.55, 'current-success': 1.62, 'current-danger': 1.48, 'current-warning': 1.51, 'current-info': 1.57,
    'selected-_': 1.25, 'selected-primary': 1.25, 'selected-accent': 1.22, 'selected-secondary': 1.25, 'selected-tertiary': 1.25, 'selected-success': 1.28, 'selected-danger': 1.2, 'selected-warning': 1.23, 'selected-info': 1.26,
  },
};

// A filled NavLink or MenuItem paints its fill only on the item that is current, selected or open
// (its submenu), so that fill is the only thing that shows the state (the weight of a current one
// aside). The amber warning fill read 1.93:1 on the light page for the current page and 1.7:1 for
// a selected or open item (6.91:1 and 6.05:1 with the orange of 1.16.1), and 1.17 to 2.81:1 on the
// fills; a glide pill resting on the current link is the same fill. Held to 3:1 against what is
// around it, as the checked toggles and the dot-only Badge: by the fill or by an edge.
test.describe('the current item of a filled NavLink or MenuItem', () => {
  for (const surface of MARK_SURFACES) {
    test(`stands apart at 3:1 from ${SURFACE_NAME[surface]}, in every appearance: current, selected, open and under a glide pill`, async ({ page }) => {
      const measured = await currentContrast(page, `[data-testid^="mark-${surface}-cur-"][data-testid*="-filled-"]`);
      expect(currentProblems(measured, surface, 'filled', KNOWN_CURRENT_FILL[surface])).toEqual([]);
    });
  }

  for (const scheme of MARK_SCHEMES) {
    test(`a filled warning one stands apart at 3:1 from a filled Card of every appearance (${scheme})`, async ({ page }) => {
      const measured = await currentContrast(page, `[data-testid^="mark-${scheme}-fill-"][data-testid*="-cur-"][data-testid$="-filled-warning"]`);
      expect(MARK_FILLS.flatMap(fill => currentProblems(measured, `${scheme}-fill-${fill}`, 'filled', {}, ['warning']))).toEqual([]);
    });
  }

  for (const surface of MARK_SURFACES) {
    test(`an outline one's tint stands apart from ${SURFACE_NAME[surface]} no less than measured (known gap)`, async ({ page }) => {
      const measured = await currentContrast(page, `[data-testid^="mark-${surface}-cur-"][data-testid*="-outline-"]`);
      expect(currentProblems(measured, surface, 'outline', KNOWN_CURRENT_TINT[surface])).toEqual([]);
    });
  }
});

// An outline or ghost NavLink's indicator is the accent mark, drawn on the item's surface: on the
// page that reads (the test above), but on a fill an outline item paints the fill's pressed step
// and a ghost one nothing, and the accent mark read 1.0 to 2.74:1 there (1.0:1 on the accent fill).
// On a fill the mark takes the fill's text color, as the focus ring, the toggle edges and Progress
// do; off a fill it stays the accent mark, and on a filled item the item's own text color. The
// filled items read 3:1 on every fill already and are held there.
test.describe('an active NavLink\'s indicator on a fill', () => {
  for (const scheme of MARK_SCHEMES) {
    test(`shows at 3:1 on the item, in a filled Card of every appearance, in every appearance and variant, squircle and sharp (${scheme})`, async ({ page }) => {
      const measured = await markContrast(page, `[data-testid^="mark-${scheme}-fill-"][data-testid*="-nav-"]`, { own: true, exceptBackground: true });
      expect(low(measured, MARK_FILLS.flatMap(fill => NAV_INDICATORS.flatMap(kind => idsOf(`nav-${kind}`, `${scheme}-fill-${fill}`))))).toEqual([]);
    });
  }

  test('off a fill, an outline or ghost item\'s indicator is the accent mark in every appearance', async ({ page }) => {
    // the colour of the bar (a background image) or of the edge (a crisp inset shadow), per item
    const marks = await page.evaluate(() => {
      const COLOR = /(?:rgba?|oklch|oklab|lab|lch|color|hsla?)\([^()]*\)/g;
      const out: Record<string, string> = {};
      for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-testid*="-page-nav-"], [data-testid*="-card-nav-"]'))) {
        if (!/-(outline|ghost)-/.test(el.dataset.testid!)) continue;
        const s = getComputedStyle(el);
        const bar = s.backgroundImage.match(COLOR)?.[0];
        const edge = s.boxShadow.split(/,(?![^()]*\))/).find(l => /inset/.test(l) && !/rgba\(0, 0, 0, 0\)/.test(l))?.match(COLOR)?.[0];
        out[el.dataset.testid!] = bar ?? edge ?? 'none';
      }
      return out;
    });
    const off: string[] = [];
    for (const surface of MARK_SURFACES) {
      for (const kind of NAV_INDICATORS) {
        for (const variant of ['outline', 'ghost']) {
          const ids = MARK_APPEARANCES.map(a => `mark-${surface}-nav-${kind}-${variant}-${a}`);
          const colors = new Set(ids.map(id => marks[id]));
          if (colors.size !== 1 || colors.has('none') || colors.has(undefined as unknown as string)) off.push(`${surface} ${kind} ${variant}: ${[...colors].join(' | ')}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

// The rail of a sharp indicatorStart item (a 1px line on its start edge, inactive or not) is drawn
// in the divider color. On a fill a Divider takes the fill's divider line, but an outline or ghost
// item kept its own appearance's border color there (a light gray, or the warning amber, on the
// ink fill). The rail follows the Divider's rule: on a fill it is the line a Divider draws there.
test.describe('the rail of a sharp indicatorStart NavLink on a fill', () => {
  for (const scheme of MARK_SCHEMES) {
    test(`is the line a Divider draws on that fill, in every appearance and variant (${scheme})`, async ({ page }) => {
      // the rail and the Divider's line, each composited over what is under it, as sRGB 0..255
      const lines = await page.evaluate((scheme) => {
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
        const groundOf = (el: Element | null) => {
          const chain: Element[] = [];
          for (let n = el; n; n = n.parentElement) chain.unshift(n);
          return chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
        };
        const COLOR = /(?:rgba?|oklch|oklab|lab|lch|color|hsla?)\([^()]*\)/g;
        const out: Record<string, { line: number[]; divider: number[] }> = {};
        for (const rail of Array.from(document.querySelectorAll<HTMLElement>(`[data-testid^="mark-${scheme}-fill-"][data-testid*="-rail-"]`))) {
          const fill = rail.closest('[data-testid^="mark-surface-"]')!;
          const divider = fill.querySelector<HTMLElement>(':scope > [data-testid$="-divider"]')!;
          // a 1px inset shadow on the start edge, or a 1px border there
          const s = getComputedStyle(rail);
          const layer = s.boxShadow.split(/,(?![^()]*\))/).find(l => {
            const [x = 0, y = 0] = l.replace(COLOR, '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
            return /\binset\b/.test(l) && Math.abs(x) === 1 && y === 0;
          });
          const start = s.direction === 'rtl' ? 'right' : 'left';
          const border = parseFloat(s.getPropertyValue(`border-${start}-width`)) >= 1 && !['none', 'hidden'].includes(s.getPropertyValue(`border-${start}-style`)) ? s.getPropertyValue(`border-${start}-color`) : undefined;
          const color = layer?.match(COLOR)?.[0] ?? border;
          out[rail.dataset.testid!] = {
            line: color ? over(toRgba(color), groundOf(rail)).slice(0, 3) : [],
            divider: over(toRgba(getComputedStyle(divider).backgroundColor), groundOf(divider.parentElement)).slice(0, 3),
          };
        }
        return out;
      }, scheme);
      const off = MARK_FILLS.flatMap(fill => idsOf('rail', `${scheme}-fill-${fill}`)).flatMap(id => {
        const read = lines[id];
        if (!read) return [`${id}: not drawn`];
        if (!read.line.length) return [`${id}: draws no rail`];
        const by = Math.max(...read.line.map((v, i) => Math.abs(v - read.divider[i])));
        return by > 3 ? [`${id}: rail rgb(${read.line.map(Math.round)}), the Divider rgb(${read.divider.map(Math.round)})`] : [];
      });
      expect(off).toEqual([]);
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
 *  gap may shrink, never grow: a reading below its pin fails, and so does a pin that now reads 3:1.
 *  The filled warning segment is not among them: its amber fill read 1.33:1 on the light page and a
 *  light Card (4.61:1 with the orange of 1.16.1), a gap the amber brought, so it is held to 3:1 by
 *  an edge, as the checked toggles and the dot-only Badge are. */
const KNOWN_SEGMENT: Record<string, Record<string, number>> = {
  'light-page': { 'outline-_': 1.26, 'outline-primary': 1.26, 'outline-accent': 1.66, 'outline-secondary': 1.26, 'outline-tertiary': 1.26, 'outline-success': 1.4, 'outline-danger': 1.76, 'outline-warning': 1.33, 'outline-info': 1.32, 'ghost-_': 1.27, 'ghost-primary': 1.27, 'ghost-accent': 1.26, 'ghost-secondary': 1.27, 'ghost-tertiary': 1.27, 'ghost-success': 1.23, 'ghost-danger': 1.29, 'ghost-warning': 1.26, 'ghost-info': 1.24 },
  'light-card': { 'outline-_': 1.26, 'outline-primary': 1.26, 'outline-accent': 1.66, 'outline-secondary': 1.26, 'outline-tertiary': 1.26, 'outline-success': 1.4, 'outline-danger': 1.76, 'outline-warning': 1.33, 'outline-info': 1.32, 'ghost-_': 1.27, 'ghost-primary': 1.27, 'ghost-accent': 1.26, 'ghost-secondary': 1.27, 'ghost-tertiary': 1.27, 'ghost-success': 1.23, 'ghost-danger': 1.29, 'ghost-warning': 1.26, 'ghost-info': 1.24 },
  'dark-page': { 'outline-_': 1.44, 'outline-primary': 1.44, 'outline-accent': 2.22, 'outline-secondary': 1.31, 'outline-tertiary': 1.23, 'outline-success': 2.82, 'outline-danger': 2.36, 'outline-info': 2.87, 'ghost-_': 1.38, 'ghost-primary': 1.38, 'ghost-accent': 1.35, 'ghost-secondary': 1.38, 'ghost-tertiary': 1.38, 'ghost-success': 1.41, 'ghost-danger': 1.32, 'ghost-warning': 1.36, 'ghost-info': 1.4, 'filled-accent': 2.88, 'filled-secondary': 2.56, 'filled-success': 2.82, 'filled-info': 2.87 },
  'dark-card': { 'outline-_': 1.44, 'outline-primary': 1.44, 'outline-accent': 2.22, 'outline-secondary': 1.31, 'outline-tertiary': 1.23, 'outline-success': 2.82, 'outline-danger': 2.36, 'outline-info': 2.87, 'ghost-_': 1.55, 'ghost-primary': 1.55, 'ghost-accent': 1.52, 'ghost-secondary': 1.55, 'ghost-tertiary': 1.55, 'ghost-success': 1.62, 'ghost-danger': 1.48, 'ghost-warning': 1.51, 'ghost-info': 1.57, 'filled-accent': 2.88, 'filled-secondary': 2.56, 'filled-success': 2.82, 'filled-info': 2.87 },
};

/** Runs in the page: per SegmentedControl whose selected segment's radio `selector` matches (ids
 *  ending in `-on`), the best of the selected surface's fill and its edges (a border, a crisp
 *  shadow) against the segment beside it that is not selected, composited over the track. */
async function segmentContrast(page: Page, selector: string) {
  return page.evaluate((selector) => {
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
    for (const on of Array.from(document.querySelectorAll<HTMLInputElement>(selector))) {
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
  }, selector);
}

test.describe('the selected segment of a SegmentedControl', () => {
  test('stands apart from the segment that is not selected at 3:1, or no less than measured where the gap is known, on the four surfaces', async ({ page }) => {
    const measured = await segmentContrast(page, 'input[data-testid^="mark-"][data-testid$="-on"]');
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

  for (const scheme of MARK_SCHEMES) {
    test(`a filled warning one stands apart at 3:1 on a filled Card of every appearance (${scheme})`, async ({ page }) => {
      const measured = await segmentContrast(page, `input[data-testid^="mark-${scheme}-fill-"][data-testid$="-seg-filled-warning-on"]`);
      const ids = MARK_FILLS.map(fill => `mark-${scheme}-fill-${fill}-seg-filled-warning`);
      expect(low(measured, ids)).toEqual([]);
    });
  }
});
