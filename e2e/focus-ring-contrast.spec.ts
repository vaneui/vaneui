import { test, expect } from './base';

// A focus ring shows where the keyboard is, so it needs 3:1 against the surface it is drawn on
// (WCAG 2.4.7 and 1.4.11). axe does not check focus indicators, and the rings were only ever looked
// at on the page and in an outline Card: on a filled Card a control's ring took its own
// appearance's focus color, which is the accent fill itself.
//
// Here every control that draws a ring gets keyboard focus on the page, on a Card, inside a filled
// Card of every appearance (also one wrapper deeper, and in an outline Card on the fill), on two
// seed colours, in a filled Section, Alert and Accordion, in the light scheme, the dark scheme and
// on a dark Card (fixtures/focus-ring-fixtures.tsx). The ring's color is measured against the
// surface under it: the nearest background behind an outline drawn outside the control, the
// control's own background behind one drawn inside it (or a field's inset line).
//
// The text fields (Input, Textarea, Select) and the SegmentedControl are there in every variant
// and appearance. A field draws its focus line on its own background and a segment its ring on
// the control's track, in the appearance's focus color: a ghost one paints no background, so on a
// fill that line sat on the fill, which the focus color can match (a ghost Input on the accent
// fill measured 1.0:1, 1.0 to 3.0:1 on the dark fills), and a filled field drew it on its own
// fill, with a halo at half strength around it (1.0 to 3.0:1, on the page and a Card 1.8 to 2.6:1).
// The ring of a warning segment measured 2.93:1 on its track in the light scheme.

test.use({ sections: ['FocusRingFixtures'] });

const MIN_RING_CONTRAST = 3;
const SCHEMES = ['light', 'dark', 'raised'] as const;

type Ring = { id: string; ratio: number; ring: string; surface: string; note?: string };

for (const scheme of SCHEMES) {
  test(`focus rings reach ${MIN_RING_CONTRAST}:1 against their surface (${scheme})`, async ({ page, testPage }) => {
    // about 1,750 controls a scheme, each focused in turn
    test.setTimeout(120_000);
    await page.goto(testPage);
    await page.waitForSelector(`[data-testid="ring-${scheme}"]`);
    // a key press first, so that focus from script shows the ring (:focus-visible) as Tab would
    await page.keyboard.press('Shift');

    const rings: Ring[] = await page.evaluate((root) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      type Rgba = [number, number, number, number];
      const toRgba = (color: string): Rgba => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000';
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const over = (top: Rgba, under: Rgba): Rgba =>
        [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
      const luminance = (color: Rgba) => {
        const [r, g, b] = color.slice(0, 3).map((channel) => {
          const c = channel / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: Rgba, b: Rgba) => {
        const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (lighter + 0.05) / (darker + 0.05);
      };
      const css = (c: Rgba) => `rgb(${c.slice(0, 3).join(' ')})`;
      /** The color an element shows: its own background over everything behind it. */
      const surfaceOf = (el: Element | null): Rgba => {
        const layers: Rgba[] = [];
        for (let a = el; a; a = a.parentElement) {
          const bg = toRgba(getComputedStyle(a).backgroundColor);
          if (bg[3] > 0) layers.push(bg);
          if (bg[3] >= 1) break;
        }
        let out: Rgba = [255, 255, 255, 1];
        for (const layer of layers.reverse()) out = over(layer, out);
        return out;
      };

      const section = document.querySelector(`[data-testid="ring-${root}"]`)!;
      const targets: [string, HTMLElement][] = [
        ...Array.from(section.querySelectorAll<HTMLElement>('[data-ring]')).map((el) => [el.dataset.ring!, el] as [string, HTMLElement]),
        ...Array.from(section.querySelectorAll<HTMLElement>('.vane-accordion-summary')).map((el, i) => [`${root}-accordion-accent/summary-${i + 1}`, el] as [string, HTMLElement]),
      ];
      const out: { id: string; ratio: number; ring: string; surface: string; note?: string }[] = [];
      for (const [id, marked] of targets) {
        const focusable = 'a[href], button, input, select, textarea, summary, [tabindex]';
        const target = marked.matches(focusable) ? marked : marked.querySelector<HTMLElement>(focusable) ?? marked;
        target.focus();
        if (document.activeElement !== target || !target.matches(':focus-visible')) {
          out.push({ id, ratio: 0, ring: '', surface: '', note: 'no keyboard focus' });
          continue;
        }
        // the element that draws the ring: a segment draws it on its label
        const drawn = target.closest<HTMLElement>('.vane-segmented-control-item') ?? target;
        // the ring color fades in (a transition): read where it settles
        for (const animation of drawn.getAnimations()) animation.finish();
        const style = getComputedStyle(drawn);
        let ring: Rgba | null = null;
        let surface: Rgba;
        if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) {
          ring = toRgba(style.outlineColor);
          const inside = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth) <= 0;
          surface = inside ? surfaceOf(drawn) : surfaceOf(drawn.parentElement);
        } else {
          // a field: its border line drawn inside it in the focus color (an inset ring), and a halo
          // around it. Either one shows the focus when it reaches the ratio against what it is drawn
          // on: the line on the field's own background, the halo on the surface around the field.
          surface = surfaceOf(drawn);
          let best = -1;
          for (const layer of style.boxShadow.split(/,(?![^(]*\))/)) {
            const color = layer.match(/[a-z-]+\([^)]*\)/)?.[0];
            if (!color) continue;
            const inset = /\binset\b/.test(layer);
            const spread = (layer.replace(color, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat)[3] ?? 0;
            // an outer shadow with no spread is a shadow, not a ring
            if (!inset && spread <= 0) continue;
            const layerColor = toRgba(color);
            const under = inset ? surfaceOf(drawn) : surfaceOf(drawn.parentElement);
            const ratio = contrast(over(layerColor, under), under);
            if (ratio > best) { best = ratio; ring = layerColor; surface = under; }
          }
        }
        if (!ring || ring[3] === 0) {
          out.push({ id, ratio: 0, ring: '', surface: css(surface), note: 'no ring drawn' });
          continue;
        }
        const shown = over(ring, surface);
        out.push({ id, ratio: Math.round(contrast(shown, surface) * 100) / 100, ring: css(shown), surface: css(surface) });
      }
      (document.activeElement as HTMLElement | null)?.blur();
      return out;
    }, scheme);

    // the sweep only means something while it reaches the controls: every text field and
    // SegmentedControl in each variant and appearance on each of the 13 surfaces too
    expect(rings.length).toBeGreaterThan(1700);
    expect(rings.filter((r) => /\/(input|textarea|select|segment)-(outline|ghost|filled)-\w+$/.test(r.id)).length).toBe(13 * 4 * 3 * 9);
    const faint = rings.filter((r) => r.ratio < MIN_RING_CONTRAST - 0.005).map((r) => `${r.id}: ${r.note ?? `${r.ratio}:1 ${r.ring} on ${r.surface}`}`);
    expect(faint).toEqual([]);
  });
}
