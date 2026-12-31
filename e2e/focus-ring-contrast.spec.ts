import { test, expect } from './base';

// A focus ring needs 3:1 against the surface it is drawn on (WCAG 2.4.7, 1.4.11), which axe does not check.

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
          // a field's line counts against its own background, its halo against the surface around it; either is enough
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

    // fewer rings than this means the sweep no longer reaches every control on the 13 surfaces
    expect(rings.length).toBeGreaterThan(1700);
    expect(rings.filter((r) => /\/(input|textarea|select|segment)-(outline|ghost|filled)-\w+$/.test(r.id)).length).toBe(13 * 4 * 3 * 9);
    const faint = rings.filter((r) => r.ratio < MIN_RING_CONTRAST - 0.005).map((r) => `${r.id}: ${r.note ?? `${r.ratio}:1 ${r.ring} on ${r.surface}`}`);
    expect(faint).toEqual([]);
  });
}

// An Accordion's row has no appearance, but draws the same ring as a Button, inside the row it is on.

for (const scheme of SCHEMES) {
  test(`an Accordion row reached with Tab draws the ring the Button in its item draws, at 3:1 (${scheme})`, async ({ page, testPage }) => {
    // 27 Accordions with two real Tab presses each take about 100s, and more on a busy machine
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

// A ring is read where it is painted, from 0.5 to 3.5px inside and outside the border edge.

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
  /** The surface `at` px from the border edge (negative inside), under the shadow layers and the outline. */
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
/** The threshold pixels.ts counts a changed pixel by. */
const MIN_CHANNEL_CHANGE = 32;

// An option's tint is no cue on its own (1.09:1), so it draws a ring, at 3:1 on its own background.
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

// An invalid field draws its danger line at rest too, so only what focus changes counts, at 3:1.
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

      // 13 surfaces, invalid two ways, three controls, three variants, nine appearances
      expect(fields.length).toBe(13 * 2 * 3 * 3 * 9);
      expect(fields.filter((f) => f.note).map((f) => `${f.id}: ${f.note}`)).toEqual([]);
      const unchanged = fields.filter((f) => !f.changed).map((f) => f.id);
      const faint = fields.filter((f) => f.changed && f.shows < MIN_RING_CONTRAST - 0.005).map((f) => `${f.id}: ${f.shows}:1, ${f.showsAt}`);
      expect.soft(unchanged, `(b) focused and at rest look the same: ${unchanged.length} of ${fields.length}`).toEqual([]);
      expect(faint, `(a) what focus changes is under ${MIN_RING_CONTRAST}:1 against what it is drawn on: ${faint.length} of ${fields.length}`).toEqual([]);
    });
  }
});

// What focus changes has to stand out by 3:1 from the field at rest too, not only from the surface around it.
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

// A --focus-color set on a control, by `style` or a className, colors all its focus. The docs show both.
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
        // alpha is left out: only the hue tells whose color the halo is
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

  // On an invalid field it colors the halo alone: the line stays the invalid cue and must not change.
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
          // the invalid cue: the line at rest against what the valid twin shows on the same pixels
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

      // two surfaces, three variants; 4 fields invalid by the prop and 5 by :user-invalid
      expect(fields.length).toBe(2 * 3 * (4 + 5));
      const wrong = fields.filter((f) => !f.ok).map((f) => `${f.id}: ${f.parts}`);
      expect(wrong, `want the halo in ${CUSTOM_FOCUS_COLOR}, and the line at rest, unlike the valid field's, kept on focus`).toEqual([]);
    });
  }
});

type Outline = { style: string; width: string; offset: string; color: string };

// A linked Row, Col, Stack, Text or title is a link like a linked Card, so its ring is the same one.
test.describe('a linked box or text', () => {
  test.use({ sections: ['LinkedBoxRingFixtures'] });

  for (const scheme of ['light', 'dark'] as const) {
    test(`draws the ring a linked Card of its appearance draws, on every surface (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="linked-box-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      await page.keyboard.press('Shift');

      const rings: Record<string, Outline> = await page.evaluate((root) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const boxes = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="linked-box-${root}"] [data-linked]`));
        return Object.fromEntries(boxes.map((box) => {
          box.focus();
          const style = getComputedStyle(box);
          const focused = document.activeElement === box && box.matches(':focus-visible');
          return [box.dataset.linked!, {
            style: focused ? style.outlineStyle : 'no keyboard focus', width: style.outlineWidth, offset: style.outlineOffset, color: kit.css(kit.toRgba(style.outlineColor)),
          }];
        }));
      }, scheme);

      const ids = Object.keys(rings);
      // four surfaces, 17 looks, four boxes and four texts; then the three tab stops
      expect(ids.length).toBe(4 * 17 * (4 + 4) + 3);
      const cardOf = (id: string) => rings[id.replace(/[^/]+$/, 'card')];
      const say = (ring: Outline) => `${ring.width} ${ring.style} ${ring.color} at ${ring.offset}`;
      expect(ids.filter((id) => id.endsWith('/card') && rings[id].style !== 'solid')).toEqual([]);
      const off = ids.filter((id) => say(rings[id]) !== say(cardOf(id))).map((id) => `${id}: ${say(rings[id])}, the Card ${say(cardOf(id))}`);
      expect(off).toEqual([]);
    });
  }
});

// The browser's own ring (`auto`) is thin and in a color of its own, which a surface may hide.
test.describe('every component with an href', () => {
  test.use({ sections: ['LinkRingFixtures'] });

  for (const scheme of ['light', 'dark'] as const) {
    test(`draws the theme's focus ring, on the page and on a filled Card (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="link-ring-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      await page.keyboard.press('Shift');

      const links = await page.evaluate((root) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="link-ring-${root}"] [data-link-ring]`));
        return els.map((el) => {
          el.focus();
          const { outlineStyle, outlineWidth, outlineOffset, outlineColor } = getComputedStyle(el);
          const inside = parseFloat(outlineOffset) + parseFloat(outlineWidth) <= 0;
          const surface = kit.surfaceOf(inside ? el : el.parentElement);
          const shown = kit.over(kit.toRgba(outlineColor), surface);
          return {
            id: el.dataset.linkRing!, link: el.matches('a[href]'), focused: document.activeElement === el && el.matches(':focus-visible'),
            ring: `${outlineWidth} ${outlineStyle}`, ratio: Math.round(kit.contrast(shown, surface) * 100) / 100, colors: `${kit.css(shown)} on ${kit.css(surface)}`,
          };
        });
      }, scheme);

      // the page, a Card and eight filled Cards; 17 components, a title with a router's link, a Text in a Text
      expect(links.length).toBe(10 * (17 + 2));
      expect(links.filter((link) => !link.link || !link.focused).map((link) => link.id)).toEqual([]);
      const off = links.filter((link) => link.ring !== '2px solid' || link.ratio < MIN_RING_CONTRAST - 0.005)
        .map((link) => `${link.id}: ${link.ring}, ${link.ratio}:1, ${link.colors}`);
      expect(off, `${off.length} of ${links.length} links`).toEqual([]);
    });
  }
});

// The surface around a box may paint the color of the box's own ring, also with no wrapper between the two.
test.describe('a control placed directly on a surface, with no wrapper between them', () => {
  test.use({ sections: ['DirectRingFixtures'] });

  for (const scheme of SCHEMES) {
    test(`draws its ring at ${MIN_RING_CONTRAST}:1 on that surface (${scheme})`, async ({ page, testPage }) => {
      test.setTimeout(120_000);
      await page.goto(testPage);
      await page.waitForSelector(`[data-testid="direct-ring-${scheme}"]`);
      await page.addStyleTag({ content: NO_TRANSITIONS });
      await page.evaluate(installRingKit);
      await page.keyboard.press('Shift');

      const rings: Ring[] = await page.evaluate((root) => {
        const kit = (window as unknown as { ringKit: Kit }).ringKit;
        const boxes = Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="direct-ring-${root}"] [data-direct-ring]`));
        return boxes.map((box) => {
          const id = box.dataset.directRing!;
          const surface = kit.surfaceOf(box.parentElement);
          box.focus();
          const outline = kit.lookOf(box).outline;
          if (document.activeElement !== box || !box.matches(':focus-visible') || !outline || outline.offset < 0) {
            return { id, ratio: 0, ring: '', surface: kit.css(surface), note: outline ? 'no keyboard focus' : 'no ring drawn' };
          }
          const shown = kit.over(outline.color, surface);
          return { id, ratio: Math.round(kit.contrast(shown, surface) * 100) / 100, ring: kit.css(shown), surface: kit.css(surface) };
        });
      }, scheme);

      // 12 surfaces, each alone, with an outline and with a filled Card; 27 Cards, 15 boxes, 20 texts, a Button, a Link
      expect(rings.length).toBe(12 * 3 * (27 + 15 + 20 + 2));
      const faint = rings.filter((r) => r.ratio < MIN_RING_CONTRAST - 0.005).map((r) => `${r.id}: ${r.note ?? `${r.ratio}:1 ${r.ring} on ${r.surface}`}`);
      expect(faint, `${faint.length} of ${rings.length} rings`).toEqual([]);
    });
  }
});
