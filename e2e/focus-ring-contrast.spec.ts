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
//
// After the sweep: the ring of the focused option in an open Select list (every Select of the
// sweep), focus on an invalid field (InvalidFieldFocusFixtures), and a --focus-color set on a
// control (CustomFocusColorFixtures).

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
        // the rows of the filled accent Accordion (the rows of the others are marked on their items)
        ...Array.from(section.querySelectorAll<HTMLElement>('.vane-accordion-summary')).filter((el) => !el.closest('[data-ring]'))
          .map((el, i) => [`${root}-accordion-accent/summary-${i + 1}`, el] as [string, HTMLElement]),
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

// ── The Accordion row ────────────────────────────────────────────────────────────────────────────
// Reached with Tab, an Accordion row (its summary) draws the ring every control draws: a 2px solid
// line in the color the Button in its open item draws, at 3:1 against the row it is drawn in. The
// row has no appearance of its own, so a ring color keyed on an appearance never reached it (1.13.2
// drew the browser's default outline there), and a ring taken from the fill around the Accordion
// was drawn on the outline Accordion's own surface, which a fill does not reach (the fill's text
// color on white). It is the one focusable part with no appearance whose theme maps `focusVisible`
// through the appearance; the Breadcrumb item, the other part without one, is in the sweep above.
// The Accordion clips its rows to its corners, so the ring sits inside the row; focus-ring-clip.spec.ts
// checks that none of it is cut off. Every Accordion of the sweep: an outline and a ghost one on each
// of the 13 surfaces, and the filled accent one.

for (const scheme of SCHEMES) {
  test(`an Accordion row reached with Tab draws the ring the Button in its item draws, at 3:1 (${scheme})`, async ({ page, testPage }) => {
    // 27 Accordions, each reached with two real Tab presses: about 80s alone and 100s next to
    // this spec's other tests on four workers (2026-12-22, Chromium), and over 120s in a full run
    // on four workers, so room for a busy machine
    test.setTimeout(300_000);
    await page.goto(testPage);
    await page.waitForSelector(`[data-testid="ring-${scheme}"]`);
    await page.addStyleTag({ content: NO_TRANSITIONS });
    await page.evaluate(installRingKit);
    const count = await page.evaluate((root) => {
      const rows = Array.from(document.querySelectorAll(`[data-testid="ring-${root}"] .vane-accordion-summary`))
        .filter((row) => row.parentElement!.querySelector('.vane-button'));
      rows.forEach((row, i) => row.setAttribute('data-tab-row', String(i)));
      return rows.length;
    }, scheme);
    expect(count).toBe(13 * 2 + 1);

    const off: string[] = [];
    for (let i = 0; i < count; i++) {
      // Tab from a button placed just before the Accordion, then on into the item's Button
      const id = await page.evaluate((i) => {
        const row = document.querySelector(`[data-tab-row="${i}"]`)!;
        const before = document.createElement('button');
        before.textContent = 'Before';
        before.setAttribute('data-tab-before', '');
        row.closest('.vane-accordion')!.before(before);
        before.focus();
        return row.parentElement!.getAttribute('data-ring') ?? `accordion-accent/summary-${i}`;
      }, i);
      const ringAt = () => page.evaluate(() => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const el = document.activeElement as HTMLElement;
        const style = getComputedStyle(el);
        const ring = kit.toRgba(style.outlineColor);
        const inside = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth) <= 0;
        const surface = inside ? kit.surfaceOf(el) : kit.surfaceOf(el.parentElement);
        return {
          row: el.hasAttribute('data-tab-row'), button: el.matches('.vane-button'), visible: el.matches(':focus-visible'),
          style: style.outlineStyle, width: style.outlineWidth, color: kit.css(ring),
          ratio: Math.round(kit.contrast(kit.over(ring, surface), surface) * 100) / 100,
        };
      });
      await page.keyboard.press('Tab');
      const row = await ringAt();
      await page.keyboard.press('Tab');
      const button = await ringAt();
      await page.evaluate(() => document.querySelector('[data-tab-before]')?.remove());
      if (!row.row || !row.visible) { off.push(`${id}: Tab did not reach the row`); continue; }
      if (!button.button) { off.push(`${id}: Tab from the row did not reach the Button in its item`); continue; }
      if (row.style !== 'solid' || row.width !== '2px' || row.color !== button.color || row.ratio < MIN_RING_CONTRAST) {
        off.push(`${id}: the row draws ${row.width} ${row.style} ${row.color} at ${row.ratio}:1, its Button ${button.width} ${button.style} ${button.color}`);
      }
    }
    expect(off).toEqual([]);
  });
}

// ── Measures shared by the tests below ───────────────────────────────────────────────────────────
// A ring is read where it is painted: at a distance from the element's border edge (negative
// inside it), over what is under it there (the element's own surface inside, the surface around it
// outside). The probes run 0.5 to 3.5px each way, so a 1px line, a 2px outline drawn inside and a
// 3px halo outside are each read on their own pixels.

type Rgba = [number, number, number, number];
type Look = {
  layers: { color: Rgba; spread: number; inset: boolean }[];
  outline: { color: Rgba; width: number; offset: number } | null;
  border: { color: Rgba; width: number };
};
type Kit = {
  toRgba(color: string): Rgba;
  over(top: Rgba, under: Rgba): Rgba;
  contrast(a: Rgba, b: Rgba): number;
  css(color: Rgba): string;
  surfaceOf(el: Element | null): Rgba;
  lookOf(el: Element): Look;
  shownAt(look: Look, at: number, inside: Rgba, outside: Rgba): Rgba;
  probes: number[];
};

/** Puts the measures on `window.ringKit`, for the page.evaluate calls below. */
function installRingKit() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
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
  const css = (c: Rgba) => `rgb(${c.slice(0, 3).map(Math.round).join(' ')})`;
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
  /** The rings an element draws: its box-shadow layers, its outline and its border. */
  const lookOf = (el: Element): Look => {
    const style = getComputedStyle(el);
    const layers = style.boxShadow === 'none' ? [] : style.boxShadow.split(/,(?![^(]*\))/).map((layer) => {
      const color = layer.match(/[a-z-]+\([^)]*\)/)?.[0] ?? 'transparent';
      const lengths = (layer.replace(color, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      return { color: toRgba(color), spread: lengths[3] ?? 0, inset: /\binset\b/.test(layer) };
    });
    const outlined = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
    return {
      layers,
      outline: outlined ? { color: toRgba(style.outlineColor), width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset) } : null,
      border: { color: toRgba(style.borderTopColor), width: style.borderTopStyle === 'none' ? 0 : parseFloat(style.borderTopWidth) },
    };
  };
  /** The color shown `at` px from the border edge (negative inside): the surface there, then the
   *  layers that cover it, the first box-shadow layer on top and the outline over everything. */
  const shownAt = (look: Look, at: number, inside: Rgba, outside: Rgba): Rgba => {
    let shown = at < 0 ? inside : outside;
    const layers = [...look.layers].reverse();
    if (at > 0) {
      // an outer shadow with no spread is a shadow, not a ring
      for (const layer of layers) if (!layer.inset && at < layer.spread) shown = over(layer.color, shown);
    } else if (-at < look.border.width) {
      shown = over(look.border.color, shown);
    } else {
      for (const layer of layers) if (layer.inset && -at - look.border.width < layer.spread) shown = over(layer.color, shown);
    }
    if (look.outline && at > look.outline.offset && at < look.outline.offset + look.outline.width) shown = over(look.outline.color, shown);
    return shown;
  };
  (window as unknown as { ringKit: Kit }).ringKit = {
    toRgba, over, contrast, css, surfaceOf, lookOf, shownAt, probes: [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5],
  };
}

const NO_TRANSITIONS = '*, *::before, *::after { transition: none !important; }';
/** The focus color CustomFocusColorFixtures sets on its controls (the violet the docs show). */
const CUSTOM_FOCUS_COLOR = '#7c3aed';
/** The least difference, in some channel, between a field's look and another of it that a user can
 *  tell apart: the threshold pixels.ts counts a changed pixel by. */
const MIN_CHANNEL_CHANGE = 32;

// The option under keyboard focus in an open Select list draws a ring inside it, on the option's
// own background (the list's hover step): the tint alone was 1.09:1 on the list, and forced colors
// drop tints. The list is the field's: an outline or ghost field opens a list of the page's or the
// raised surface, a filled field a list of its own fill. A ring in the color of a ring around the
// field (the fill's text color on a fill) was white on the white list of a field on the ink fill,
// and the focus color sat at 1.15 to 2.98:1 on a filled list's hover step. Every Select of the
// sweep above (each variant and appearance on each of the 13 surfaces) is opened from the keyboard
// and the option after the selected one focused with the arrow key.
for (const scheme of SCHEMES) {
  test(`the option under keyboard focus in an open Select list shows a ring at ${MIN_RING_CONTRAST}:1 on the option (${scheme})`, async ({ page, testPage }) => {
    // 351 lists, each opened and closed with the keyboard
    test.setTimeout(180_000);
    await page.goto(testPage);
    await page.waitForSelector(`[data-testid="ring-${scheme}"]`);
    const drawn = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
    test.skip(!drawn, 'the engine keeps the OS-drawn list; the stylesheet does not draw its options');
    await page.addStyleTag({ content: NO_TRANSITIONS });
    await page.evaluate(installRingKit);

    const ids = await page.locator(`[data-testid="ring-${scheme}"] select[data-ring]`)
      .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.ring!));
    // every Select of the sweep: 13 surfaces, 3 variants, 9 appearances
    expect(ids.length).toBe(13 * 3 * 9);

    const rings: Ring[] = [];
    for (const id of ids) {
      await page.locator(`select[data-ring="${id}"]`).focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowDown');
      rings.push(await page.evaluate((ringId) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const select = document.querySelector<HTMLSelectElement>(`select[data-ring="${ringId}"]`)!;
        const option = document.activeElement;
        const note = (text: string) => ({ id: ringId, ratio: 0, ring: '', surface: '', note: text });
        if (!select.matches(':open')) return note('the list did not open');
        if (!(option instanceof HTMLOptionElement) || !select.contains(option) || option.selected) return note('the arrow key moved no keyboard focus to the next option');
        if (!option.matches(':focus-visible')) return note('the focused option does not match :focus-visible');
        for (const animation of option.getAnimations()) animation.finish();
        const list = kit.over(kit.toRgba(getComputedStyle(select, '::picker(select)').backgroundColor), kit.surfaceOf(select));
        const own = kit.over(kit.toRgba(getComputedStyle(option).backgroundColor), list);
        const look = kit.lookOf(option);
        let best = { ratio: 0, ring: own, surface: own };
        for (const at of kit.probes) {
          const under = at < 0 ? own : list;
          const shown = kit.shownAt(look, at, own, list);
          const ratio = kit.contrast(shown, under);
          if (ratio > best.ratio) best = { ratio, ring: shown, surface: under };
        }
        return { id: ringId, ratio: Math.round(best.ratio * 100) / 100, ring: kit.css(best.ring), surface: kit.css(best.surface) };
      }, id));
      await page.keyboard.press('Escape');
    }

    const faint = rings.filter((r) => r.note || r.ratio < MIN_RING_CONTRAST - 0.005).map((r) => `${r.id}: ${r.note ?? `${r.ratio}:1 ${r.ring} on ${r.surface}`}`);
    expect(faint).toEqual([]);
  });
}

// An invalid field (the `invalid` prop, or :user-invalid) shows focus too. Its danger color is a
// mid tone, which a fill can match, and its resting look already draws the danger line, so what
// shows focus is only what focus changes: a filled invalid field on the light page showed focus at
// 2.8:1 at most, ghost and filled ones on the fills at 1.2 to 2.9:1, and an outline one kept the
// same line at rest and focused, so only a 2.8:1 halo told them apart (1.44 to 1.57:1 on the
// fills). Every text field, invalid both ways, in each variant and appearance on each surface of
// the sweep above, is focused in turn and compared with itself at rest, pixel by pixel across its
// edge (the probes above):
// (b) focus changes its look: some pixel moves by more than 32 in a channel (the threshold
//     pixels.ts counts a changed pixel by);
// (a) what focus changes reaches 3:1 against what it is drawn on, read as the sweep above reads a
//     line and a halo (the field's own surface inside its edge, the surface around it outside).
// A line that is the same at rest is not focus. Valid fields meet the same bar today: their focus
// line moves from the edge color to the focus color, at 3:1 on the field.
// The danger look itself (the line color, the icon, aria-invalid) is checked in design-defaults,
// field-states and input-error.
test.describe('focus on an invalid field', () => {
  test.use({ sections: ['InvalidFieldFocusFixtures'] });

  for (const scheme of SCHEMES) {
    test(`changes the field's look, at ${MIN_RING_CONTRAST}:1 against what it is drawn on (${scheme})`, async ({ page, testPage }) => {
      // about 2,100 fields a scheme, each focused in turn
      test.setTimeout(180_000);
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="invalid-focus-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      // a submit attempt turns the required, empty fields :user-invalid
      await page.evaluate((root) => {
        document.querySelectorAll<HTMLFormElement>(`[data-testid="invalid-focus-${root}"] form[data-user-invalid-form]`).forEach((form) => form.requestSubmit());
        (document.activeElement as HTMLElement | null)?.blur();
      }, scheme);
      // a key press first, so that focus from script shows the ring (:focus-visible) as Tab would
      await page.keyboard.press('Shift');

      const fields = await page.evaluate((root) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="invalid-focus-${root}"] [data-invalid-ring]`));
        // every field at rest first: focus on one field changes no other
        const outside = els.map((el) => kit.surfaceOf(el.parentElement));
        const rest = els.map((el) => ({ look: kit.lookOf(el), inside: kit.surfaceOf(el) }));
        const out: { id: string; shows: number; showsAt: string; changed: boolean; note?: string }[] = [];
        els.forEach((el, i) => {
          const id = el.dataset.invalidRing!;
          const note = (text: string) => out.push({ id, shows: 0, showsAt: '', changed: false, note: text });
          const invalid = id.includes('/user/') ? el.matches(':user-invalid') : el.getAttribute('aria-invalid') === 'true';
          if (!invalid) return note(id.includes('/user/') ? 'not :user-invalid after a submit attempt' : 'no aria-invalid');
          el.focus();
          if (document.activeElement !== el || !el.matches(':focus-visible')) return note('no keyboard focus');
          for (const animation of el.getAnimations()) animation.finish();
          const look = kit.lookOf(el);
          const inside = kit.surfaceOf(el);
          let shows = { ratio: 0, at: '' };
          let changed = false;
          for (const at of kit.probes) {
            const under = at < 0 ? inside : outside[i];
            const now = kit.shownAt(look, at, inside, outside[i]);
            const before = kit.shownAt(rest[i].look, at, rest[i].inside, outside[i]);
            if (![0, 1, 2].some((k) => Math.abs(now[k] - before[k]) > 32)) continue;
            changed = true;
            const ratio = kit.contrast(now, under);
            if (ratio > shows.ratio) shows = { ratio, at: `${kit.css(now)} on ${kit.css(under)} (was ${kit.css(before)}) at ${at}px` };
          }
          out.push({ id, shows: Math.round(shows.ratio * 100) / 100, showsAt: shows.at, changed });
        });
        (document.activeElement as HTMLElement | null)?.blur();
        return out;
      }, scheme);

      // the sweep only means something while it reaches the fields: 13 surfaces, invalid two ways,
      // three controls, three variants, nine appearances, every one invalid and focused
      expect(fields.length).toBe(13 * 2 * 3 * 3 * 9);
      expect(fields.filter((f) => f.note).map((f) => `${f.id}: ${f.note}`)).toEqual([]);
      const unchanged = fields.filter((f) => !f.changed).map((f) => f.id);
      const faint = fields.filter((f) => f.changed && f.shows < MIN_RING_CONTRAST - 0.005).map((f) => `${f.id}: ${f.shows}:1, ${f.showsAt}`);
      expect.soft(unchanged, `(b) focused and at rest look the same: ${unchanged.length} of ${fields.length}`).toEqual([]);
      expect(faint, `(a) what focus changes is under ${MIN_RING_CONTRAST}:1 against what it is drawn on: ${faint.length} of ${fields.length}`).toEqual([]);
    });
  }
});

// ── Focus on a valid field ───────────────────────────────────────────────────────────────────────
// An outline field draws a 3:1 line at rest, so a focus that only turns that line the focus color
// (neutral-500 to blue-600 is 1.23:1) and adds a halo at half strength (1.9 to 2.6:1 against the
// surface around the field) is hard to see: the sweep above passes it, since the blue line reaches
// 3:1 on the field's own background, but a reader compares the focused field with the field at rest.
// So what focus changes has to stand out by 3:1 both from what it is drawn on and from what was
// there before focus, somewhere around the field (WCAG 2.4.13's change of contrast): each probe
// across the field's edge, focused against at rest. On the page, on a Card and one wrapper deeper in
// a Col, in the light and the dark scheme and on a dark Card, with and without more contrast; the
// toggles and the segments too, whose rings are drawn on the surface already. Filled surfaces are
// left to the sweep above.
test.describe('focus on a valid field', () => {
  test.use({ sections: ['ValidFieldFocusFixtures'] });

  for (const contrastPref of ['no-preference', 'more'] as const) {
    for (const scheme of SCHEMES) {
      test(`changes the field's look by ${MIN_RING_CONTRAST}:1, against what it is drawn on and against the field at rest (${scheme}${contrastPref === 'more' ? ', more contrast' : ''})`, async ({ page, testPage }) => {
        test.setTimeout(120_000);
        await page.emulateMedia({ contrast: contrastPref });
        await page.goto(testPage);
        await page.waitForSelector(`[data-testid="valid-focus-${scheme}"]`);
        await page.addStyleTag({ content: NO_TRANSITIONS });
        await page.evaluate(installRingKit);
        await page.keyboard.press('Shift');

        const fields = await page.evaluate((root) => {
          const kit = (window as unknown as { ringKit: Kit }).ringKit;
          const marked = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="valid-focus-${root}"] [data-valid-ring]`));
          // the element that draws the focus: a segment draws it on its label, the rest on themselves
          const drawnOf = (el: HTMLElement) => el.closest<HTMLElement>('.vane-segmented-control-item') ?? el;
          const outside = marked.map((el) => kit.surfaceOf(drawnOf(el).parentElement));
          const rest = marked.map((el) => ({ look: kit.lookOf(drawnOf(el)), inside: kit.surfaceOf(drawnOf(el)) }));
          const out: { id: string; shows: number; showsAt: string; note?: string }[] = [];
          marked.forEach((el, i) => {
            const id = el.dataset.validRing!;
            el.focus();
            if (document.activeElement !== el || !el.matches(':focus-visible')) {
              out.push({ id, shows: 0, showsAt: '', note: 'no keyboard focus' });
              return;
            }
            const drawn = drawnOf(el);
            for (const animation of drawn.getAnimations()) animation.finish();
            const look = kit.lookOf(drawn);
            const inside = kit.surfaceOf(drawn);
            let shows = { ratio: 0, at: 'nothing changes' };
            for (const at of kit.probes) {
              const under = at < 0 ? inside : outside[i];
              const now = kit.shownAt(look, at, inside, outside[i]);
              const before = kit.shownAt(rest[i].look, at, rest[i].inside, outside[i]);
              if (![0, 1, 2].some((k) => Math.abs(now[k] - before[k]) > 32)) continue;
              const ratio = Math.min(kit.contrast(now, under), kit.contrast(now, before));
              if (ratio > shows.ratio) shows = { ratio, at: `${kit.css(now)} on ${kit.css(under)}, was ${kit.css(before)}, at ${at}px` };
            }
            out.push({ id, shows: Math.round(shows.ratio * 100) / 100, showsAt: shows.at });
          });
          (document.activeElement as HTMLElement | null)?.blur();
          return out;
        }, scheme);

        // 3 surfaces; per variant and appearance 3 text fields, a segment, and in outline and filled 3 toggles
        expect(fields.length).toBe(3 * (3 * 9 * 4 + 2 * 9 * 3));
        expect(fields.filter((f) => f.note).map((f) => `${f.id}: ${f.note}`)).toEqual([]);
        const faint = fields.filter((f) => f.shows < MIN_RING_CONTRAST - 0.005).map((f) => `${f.id}: ${f.shows}:1, ${f.showsAt}`);
        expect(faint, `what focus changes stands out under ${MIN_RING_CONTRAST}:1: ${faint.length} of ${fields.length}`).toEqual([]);
      });
    }
  }
});

// A focus color set on a control, `style={{ '--focus-color': ... }}` or
// `className="[--focus-color:...]"` (the docs show both on an Input), draws its focus in that
// color: in 1.13.2 the line and halo of every Input, Textarea and Select and the ring of a
// SegmentedControl segment were var(--focus-color). Whatever a focused control adds to its look at
// rest (a line, a halo, an outline) is that color, in each variant, on the page and on a fill,
// light and dark. (The Select option ring is left out: 1.13.2 drew none.)
test.describe('a --focus-color set on a control', () => {
  test.use({ sections: ['CustomFocusColorFixtures'] });

  for (const scheme of ['light', 'dark'] as const) {
    test(`draws its focus in that color (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="custom-focus-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      await page.keyboard.press('Shift');

      const controls = await page.evaluate(({ root, custom }) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const want = kit.toRgba(custom);
        // the halo is the color at part strength: compare the hue channels only
        const isWanted = (c: Rgba) => [0, 1, 2].every((i) => Math.abs(c[i] - want[i]) <= 4);
        const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="custom-focus-${root}"] [data-custom-focus]`));
        const drawnBy = (el: HTMLElement) => el.closest<HTMLElement>('.vane-segmented-control-item') ?? el;
        const rest = els.map((el) => kit.lookOf(drawnBy(el)));
        return els.map((el, i) => {
          const id = el.dataset.customFocus!;
          el.focus();
          if (document.activeElement !== el || !el.matches(':focus-visible')) return { id, parts: [] as string[], ok: false, note: 'no keyboard focus' };
          const drawn = drawnBy(el);
          for (const animation of drawn.getAnimations()) animation.finish();
          const look = kit.lookOf(drawn);
          const before = rest[i];
          const same = (a: Rgba, b: Rgba) => a.every((v, k) => Math.abs(v - b[k]) < 0.01 * (k === 3 ? 1 : 255));
          // what focus adds: the layers that are not there at rest, and an outline that was not
          const added = [
            ...look.layers
              .filter((layer) => layer.color[3] > 0 && (layer.inset || layer.spread > 0))
              .filter((layer) => !before.layers.some((b) => b.inset === layer.inset && b.spread === layer.spread && same(b.color, layer.color)))
              .map((layer) => ({ part: layer.inset ? 'line' : 'halo', color: layer.color })),
            ...(look.outline && look.outline.color[3] > 0 && !(before.outline && same(before.outline.color, look.outline.color))
              ? [{ part: 'outline', color: look.outline.color }] : []),
          ];
          return {
            id,
            parts: added.map((a) => `${a.part} ${kit.css(a.color)}${a.color[3] < 1 ? ` at ${Math.round(a.color[3] * 100)}%` : ''}`),
            ok: added.length > 0 && added.every((a) => isWanted(a.color)),
          };
        });
      }, { root: scheme, custom: CUSTOM_FOCUS_COLOR });

      // two surfaces, three variants, seven controls
      expect(controls.length).toBe(2 * 3 * 7);
      const wrong = controls.filter((c) => !c.ok).map((c) => `${c.id}: ${'note' in c && c.note ? c.note : c.parts.join(', ') || 'nothing added on focus'}`);
      expect(wrong, `want every focus part in ${CUSTOM_FOCUS_COLOR}`).toEqual([]);
    });
  }

  // On an invalid field (the `invalid` prop, or :user-invalid) the focus is its halo: the line is
  // the cue that the field is invalid, and focus leaves it as it is at rest (focus on an invalid
  // field, above). A --focus-color set on the field sets the color of that halo alone. Every Input,
  // Textarea and Select invalid both ways, in each variant, on the page and on the filled accent
  // Card, light and dark; the color set through `style`, and through a className where the
  // className reaches the field (a Textarea, and an Input that is only :user-invalid). The field's
  // look is read as the tests above read it: its inset box-shadow layers are the line, its outer
  // layers with a spread the halo. The line expected on focus is the one the same field draws at
  // rest, read before any field is focused, not the danger token: where the plain danger color
  // does not reach 3:1 on the field (a filled field, an outline one on a dark fill) the line is a
  // tint of it, at 3:1 (the field-edge sweep in contrast-sweep.spec.ts). That line at rest is still
  // the invalid cue, and on every surface: it is not the line the field's valid twin draws at rest
  // (the same control, variant, `--focus-color` and surface in CustomFocusControls), some pixel of
  // it differing by more than MIN_CHANNEL_CHANGE in a channel. A field that is only :user-invalid
  // has no other cue on screen (the `invalid` prop adds an error icon to an Input, not to a Textarea
  // or a Select). Measured 2026-12-20: an invalid filled field on the dark page drew rgb(64 39 38)
  // where its valid twin drew rgb(58 58 58), 20 apart at most, both ways of being invalid.
  for (const scheme of ['light', 'dark'] as const) {
    test(`sets the halo of a focused invalid field, whose line stays its invalid line at rest (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="custom-focus-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      // a submit attempt turns the required, empty fields :user-invalid
      await page.evaluate((root) => {
        document.querySelectorAll<HTMLFormElement>(`[data-testid="custom-focus-${root}"] form[data-user-invalid-form]`).forEach((form) => form.requestSubmit());
        (document.activeElement as HTMLElement | null)?.blur();
      }, scheme);
      // a key press first, so that focus from script shows the ring (:focus-visible) as Tab would
      await page.keyboard.press('Shift');

      const fields = await page.evaluate(({ root, custom, minChange }) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const want = kit.toRgba(custom);
        const near = (c: Rgba, to: Rgba) => [0, 1, 2].every((i) => Math.abs(c[i] - to[i]) <= 4);
        const shown = (c: Rgba) => `${kit.css(c)}${c[3] < 1 ? ` at ${Math.round(c[3] * 100)}%` : ''}`;
        const linesOf = (look: Look) => look.layers.filter((layer) => layer.inset && layer.color[3] > 0);
        const sameLines = (a: Look['layers'], b: Look['layers']) => a.length === b.length
          && a.every((line, k) => near(line.color, b[k].color) && Math.abs(line.color[3] - b[k].color[3]) < 0.02 && Math.abs(line.spread - b[k].spread) < 0.5);
        const scope = document.querySelector(`[data-testid="custom-focus-${root}"]`)!;
        const els = Array.from(scope.querySelectorAll<HTMLElement>('[data-custom-focus-invalid]'));
        // the valid twin of each field: `<surface>/<control>-<set>-<variant>` among the valid controls
        const twins = els.map((el) => scope.querySelector<HTMLElement>(`[data-custom-focus="${el.dataset.customFocusInvalid!.replace(/\/(prop|user)\//, '/')}"]`));
        // every field and its twin at rest first: focus on one field changes no other
        const rest = els.map((el) => ({ look: kit.lookOf(el), inside: kit.surfaceOf(el) }));
        const twinRest = twins.map((twin) => twin && { look: kit.lookOf(twin), inside: kit.surfaceOf(twin) });
        const out: { id: string; ok: boolean; parts: string }[] = [];
        els.forEach((el, i) => {
          const id = el.dataset.customFocusInvalid!;
          const note = (text: string) => out.push({ id, ok: false, parts: text });
          const invalid = id.includes('/user/') ? el.matches(':user-invalid') : el.getAttribute('aria-invalid') === 'true';
          if (!invalid) return note(id.includes('/user/') ? 'not :user-invalid after a submit attempt' : 'no aria-invalid');
          const twin = twinRest[i];
          if (!twin) return note('no valid twin');
          // the invalid cue: the line at rest, on the pixels inside the edge it covers, against what
          // the valid twin shows on the same pixels
          const restLines = linesOf(rest[i].look);
          const covered = kit.probes.filter((at) => at < 0 && (-at < rest[i].look.border.width
            || restLines.some((line) => -at - rest[i].look.border.width < line.spread)));
          const cueBy = Math.max(0, ...covered.map((at) => {
            const invalidAt = kit.shownAt(rest[i].look, at, rest[i].inside, rest[i].inside);
            const validAt = kit.shownAt(twin.look, at, twin.inside, twin.inside);
            return Math.max(...[0, 1, 2].map((k) => Math.round(Math.abs(invalidAt[k] - validAt[k]))));
          }));
          const cue = cueBy > minChange;
          el.focus();
          if (document.activeElement !== el || !el.matches(':focus-visible')) return note('no keyboard focus');
          for (const animation of el.getAnimations()) animation.finish();
          const look = kit.lookOf(el);
          const lines = linesOf(look);
          const halos = look.layers.filter((layer) => !layer.inset && layer.spread > 0 && layer.color[3] > 0);
          // an outline focus adds is a focus part too, so it takes the set color like the halo
          const before = rest[i].look.outline;
          const outline = look.outline && look.outline.color[3] > 0
            && !(before && near(before.color, look.outline.color) && Math.abs(before.color[3] - look.outline.color[3]) < 0.01)
            ? look.outline : null;
          const lineOk = restLines.length > 0 && sameLines(lines, restLines);
          const haloOk = halos.length > 0 && halos.every((halo) => near(halo.color, want));
          const outlineOk = !outline || near(outline.color, want);
          const lineText = (ls: Look['layers']) => ls.map((line) => `${shown(line.color)} ${line.spread}px`).join(' + ') || 'none';
          out.push({
            id,
            ok: lineOk && cue && haloOk && outlineOk,
            parts: [
              `line ${lineText(lines)} (at rest ${lineText(restLines)}; valid twin at rest ${lineText(linesOf(twin.look))}, apart by ${cueBy} in a channel)`,
              `halo ${halos.map((halo) => shown(halo.color)).join(' + ') || 'none'}`,
              ...(outline ? [`outline ${shown(outline.color)}`] : []),
            ].join(', '),
          });
        });
        (document.activeElement as HTMLElement | null)?.blur();
        return out;
      }, { root: scheme, custom: CUSTOM_FOCUS_COLOR, minChange: MIN_CHANNEL_CHANGE });

      // two surfaces, three variants; invalid by the prop: an Input, a Textarea and a Select with
      // `style` and a Textarea with a className; :user-invalid: those and an Input with a className
      expect(fields.length).toBe(2 * 3 * (4 + 5));
      const wrong = fields.filter((f) => !f.ok).map((f) => `${f.id}: ${f.parts}`);
      expect(wrong, `want the halo in ${CUSTOM_FOCUS_COLOR}, and the line at rest, unlike the valid field's, kept on focus`).toEqual([]);
    });
  }
});
