import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ContrastFixtures'] });

// axe at 4.5:1 on every component that shows text, in every appearance and variant, on every surface.

const SCHEMES = ['light', 'dark', 'raised'] as const;

type ContrastData = { contrastRatio?: number; fgColor?: string; bgColor?: string };

for (const scheme of SCHEMES) {
  test(`text reaches 4.5:1 on the ${scheme} surface`, async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.waitForSelector(`[data-testid="contrast-${scheme}"]`);
    const results = await new AxeBuilder({ page })
      .include(`[data-testid="contrast-${scheme}"]`)
      .withRules(['color-contrast'])
      .analyze();
    const failures = results.violations.flatMap(v => v.nodes.map((n) => {
      const data = (n.any[0]?.data ?? {}) as ContrastData;
      return `${data.contrastRatio}:1 ${data.fgColor} on ${data.bgColor}: ${n.html.slice(0, 120)}`;
    }));
    expect(failures).toEqual([]);
    // the sweep only means something while axe can read the colors
    const checked = results.passes.reduce((sum, rule) => sum + rule.nodes.length, 0);
    expect(checked).toBeGreaterThan(250);
  });
}

// A field shows by its line or its background at 3:1 (WCAG 1.4.11). A ghost field has neither, by design.
const MIN_EDGE_CONTRAST = 3;

// An invalid field's line must look different from its valid twin's: often there is no other cue.

/** The threshold pixels.ts counts a changed pixel by. */
const MIN_CHANNEL_CHANGE = 32;

/** The same cell with no state, or read-only for a field that is read-only and invalid. */
const VALID_TWIN_STATE: Record<string, string> = { invalid: '_', error: '_', readOnlyInvalid: 'readOnly', readOnlyError: 'readOnly' };

const FILL_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const anA = (word: string) => `${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word}`;

/** The catalogue modes the sweep reads, and where they put the fields. */
const SURFACE_MODES = { light: 'the light page', card: 'a light Card', dark: 'the dark page', raised: 'a dark Card' };
const FIELD_EDGE_MODES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SURFACE_MODES).map(([mode, where]) => [mode, `on ${where}`])),
  ...Object.fromEntries(FILL_APPEARANCES.map(a => [`fill-${a}`, `in ${anA(a)} filled Card`])),
  ...Object.fromEntries(FILL_APPEARANCES.map(a => [`fill-dark-${a}`, `in ${anA(a)} filled Card on the dark page`])),
};

/** A pixel just inside a field's border edge, and whether the field's line covers it. */
type LinePixel = { shown: number[]; lined: boolean };
type EdgeReading = {
  id: string; key: string; kind: string; variant: string; readOnly: boolean;
  around: number | null; own: number | null; field: number;
  pixels: LinePixel[];
};

/** One pixel each, in px inside the border edge, so a 1px line and a thicker ring are both read. */
const LINE_PROBES = [0.5, 1.5, 2.5, 3.5];

/** Runs in the page. `around` and `own` are null for a field that draws no line. */
function readFieldEdges({ selector, probes }: { selector: string; probes: number[] }): EdgeReading[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  type Rgba = number[];
  const toRgba = (color: string): Rgba => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const luminance = (color: Rgba) => {
    const [r, g, b] = color.slice(0, 3).map((channel) => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: Rgba, b: Rgba) => {
    const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return Math.round((lighter + 0.05) / (darker + 0.05) * 100) / 100;
  };
  /** The color painted at an element: its own background over those of the parts around it. */
  const surfaceOf = (el: Element | null): Rgba => {
    const layers: Rgba[] = [];
    for (let at = el; at; at = at.parentElement) {
      const bg = toRgba(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]);
  };
  /** The border where it has a width and a color, else the first inset ring that shows. */
  const edgeOf = (el: Element): Rgba | null => {
    const s = getComputedStyle(el);
    if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && toRgba(s.borderTopColor)[3] > 0) return toRgba(s.borderTopColor);
    const layers = s.boxShadow.split(/,(?![^(]*\))/).filter(l => /inset/.test(l));
    return layers.map(l => toRgba(l.match(/[a-z]+\([^)]*\)/)?.[0] ?? 'transparent')).find(c => c[3] > 0) ?? null;
  };
  /** The colors shown at `probes` px inside the border edge, over the field's own surface. */
  const pixelsOf = (el: Element, own: Rgba): LinePixel[] => {
    const s = getComputedStyle(el);
    const border = s.borderTopStyle === 'none' ? 0 : parseFloat(s.borderTopWidth);
    const borderColor = toRgba(s.borderTopColor);
    const rings = (s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\))/))
      .filter(l => /\binset\b/.test(l))
      .map((l) => {
        const color = l.match(/[a-z-]+\([^)]*\)/)?.[0] ?? 'transparent';
        return { color: toRgba(color), spread: (l.replace(color, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat)[3] ?? 0 };
      });
    return probes.map((at) => {
      let shown = own;
      let lined = false;
      if (at < border) {
        shown = over(borderColor, shown);
        lined = borderColor[3] > 0;
      } else {
        for (const ring of [...rings].reverse()) {
          if (at - border < ring.spread) {
            shown = over(ring.color, shown);
            lined ||= ring.color[3] > 0;
          }
        }
      }
      return { shown: shown.map(Math.round), lined };
    });
  };
  const out: EdgeReading[] = [];
  const fields = document.querySelectorAll(`:is(${selector}):is(input.vane-input, textarea.vane-textarea, select.vane-select):is([data-variant="outline"], [data-variant="filled"])`);
  for (const field of Array.from(fields)) {
    const cell = field.closest('[data-cat]');
    if (cell?.getAttribute('data-cat-state') === 'disabled' || field.matches(':disabled')) continue;
    const kind = field.getAttribute('aria-invalid') === 'true' ? 'invalid'
      : field.matches(':user-invalid') ? 'user-invalid'
        : field.getAttribute('data-appearance') ?? '';
    const variant = field.getAttribute('data-variant') ?? '';
    const readOnly = field.matches('[readonly], [data-readonly="true"]');
    const key = cell?.getAttribute('data-testid') ?? field.getAttribute('data-invalid-ring') ?? field.getAttribute('data-readonly-invalid') ?? '';
    const id = `${key} ${field.tagName.toLowerCase()} (${variant}, ${kind}${readOnly ? ', read-only' : ''})`;
    const own = surfaceOf(field), around = surfaceOf(field.parentElement);
    const edge = edgeOf(field);
    const pixels = pixelsOf(field, own);
    if (!edge) { out.push({ id, key, kind, variant, readOnly, around: null, own: null, field: contrast(own, around), pixels }); continue; }
    out.push({ id, key, kind, variant, readOnly, around: contrast(over(edge, own), around), own: contrast(over(edge, own), own), field: contrast(own, around), pixels });
  }
  return out;
}

/** The fields that do not show where they are, or whose danger line does not show on them. */
function faintEdges(readings: EdgeReading[]) {
  const faint: string[] = [];
  for (const { id, kind, around, own, field } of readings) {
    const byLine = around !== null && own !== null && around >= MIN_EDGE_CONTRAST && own >= MIN_EDGE_CONTRAST;
    const byBackground = field >= MIN_EDGE_CONTRAST;
    // an invalid field shows its error by a danger line; one with no line shows no error
    const errorShows = !kind.endsWith('invalid') || (own !== null && own >= MIN_EDGE_CONTRAST);
    if (!(byLine || byBackground) || !errorShows) {
      const line = around === null ? 'no line' : `line ${around}:1 against the surface, ${own}:1 against the field`;
      faint.push(`${id}: ${line}; field ${field}:1 against the surface`);
    }
  }
  return faint;
}

/** No pixel of the invalid line differs enough from the valid field's. One that draws no line fails. */
function faintInvalidCues(invalid: EdgeReading[], validOf: (reading: EdgeReading) => EdgeReading | undefined) {
  const rgb = (c: number[]) => `rgb(${c.slice(0, 3).join(' ')})`;
  const faint: string[] = [];
  for (const reading of invalid) {
    const valid = validOf(reading);
    if (!valid) { faint.push(`${reading.id}: no valid field to compare with`); continue; }
    if (!reading.pixels.some(p => p.lined)) { faint.push(`${reading.id}: draws no line`); continue; }
    let apart = { by: -1, at: '' };
    reading.pixels.forEach((pixel, i) => {
      if (!pixel.lined) return;
      const by = Math.max(...[0, 1, 2].map(k => Math.abs(pixel.shown[k] - valid.pixels[i].shown[k])));
      if (by > apart.by) apart = { by, at: `${rgb(pixel.shown)} where the valid field shows ${rgb(valid.pixels[i].shown)}, ${LINE_PROBES[i]}px inside` };
    });
    if (apart.by <= MIN_CHANNEL_CHANGE) faint.push(`${reading.id}: line ${apart.at}, apart by ${apart.by} in a channel`);
  }
  return faint;
}

test.describe('field edges', () => {
  test.use({ sections: ['CatalogueFixtures'] });

  for (const [mode, where] of Object.entries(FIELD_EDGE_MODES)) {
    test(`an outline or filled field shows its edge at 3:1 ${where}, by its line or its own background (${mode})`, async ({ page, testPage }) => {
      await page.goto(`${testPage}&catalogue=${mode}`);
      await page.waitForSelector('[data-cat]');
      const readings = await page.evaluate(readFieldEdges, { selector: `[data-cat][data-testid^="cat-${mode}-"] *`, probes: LINE_PROBES });

      // 472 outline and 108 filled fields; 127 and 27 of them are read-only and invalid at once
      for (const [variant, least, readOnlyInvalid] of [['outline', 472, 127], ['filled', 108, 27]] as const) {
        const of = readings.filter(r => r.variant === variant);
        expect(of.length, `${variant} fields`).toBeGreaterThanOrEqual(least);
        expect(of.filter(r => r.kind === 'invalid').length, `invalid ${variant} fields`).toBeGreaterThan(0);
        expect(of.filter(r => r.readOnly).length, `read-only ${variant} fields`).toBeGreaterThan(0);
        expect(of.filter(r => r.readOnly && r.kind === 'invalid').length, `read-only invalid ${variant} fields`).toBeGreaterThanOrEqual(readOnlyInvalid);
      }
      expect(faintEdges(readings)).toEqual([]);
    });

    test(`an invalid outline or filled field shows it by its line ${where}, apart from the same field when valid (${mode})`, async ({ page, testPage }) => {
      await page.goto(`${testPage}&catalogue=${mode}`);
      await page.waitForSelector('[data-cat]');
      const readings = await page.evaluate(readFieldEdges, { selector: `[data-cat][data-testid^="cat-${mode}-"] *`, probes: LINE_PROBES });
      const byKey = new Map(readings.map(r => [r.key, r]));
      // the same cell with no state, or read-only for a read-only invalid field (VALID_TWIN_STATE)
      const validOf = (r: EdgeReading) => {
        const state = /--([^-]+)$/.exec(r.key)?.[1] ?? '';
        return byKey.get(r.key.replace(/--[^-]+$/, `--${VALID_TWIN_STATE[state] ?? '_'}`));
      };
      const invalid = readings.filter(r => r.kind === 'invalid');

      // invalid by the prop and by an error, editable and read-only: 254 outline and 54 filled fields
      for (const [variant, least, readOnly] of [['outline', 254, 127], ['filled', 54, 27]] as const) {
        const of = invalid.filter(r => r.variant === variant);
        expect(of.length, `invalid ${variant} fields`).toBeGreaterThanOrEqual(least);
        expect(of.filter(r => r.readOnly).length, `read-only invalid ${variant} fields`).toBeGreaterThanOrEqual(readOnly);
      }
      for (const recipe of ['input', 'inputSections', 'textarea', 'select', 'field']) {
        const of = invalid.filter(r => r.key.startsWith(`cat-${mode}-${recipe}--`));
        expect(of.filter(r => !r.readOnly).length, `invalid ${recipe} fields`).toBeGreaterThan(0);
        expect(of.filter(r => r.readOnly).length, `read-only invalid ${recipe} fields`).toBeGreaterThan(0);
      }
      expect(invalid.filter(r => validOf(r)?.kind.endsWith('invalid')).map(r => r.id), 'valid twins that are invalid').toEqual([]);
      expect(invalid.filter(r => validOf(r) && validOf(r)!.readOnly !== r.readOnly).map(r => r.id), 'valid twins read-only where the field is not, or not where it is').toEqual([]);
      expect(faintInvalidCues(invalid, validOf)).toEqual([]);
    });
  }
});

/** The surfaces of the invalid-field fixtures that match the modes above: `<scheme>-<surface>`. */
const USER_INVALID_AT = { light: 'light-page', card: 'light-card', dark: 'dark-page', raised: 'dark-card' };

/** The Select is there read-only too; an Input or Textarea is then never :user-invalid. */
const userInvalidFields = (at: string) => `[data-invalid-ring^="${at}/user/"], [data-readonly-invalid^="${at}/user/"]`;

/** With transitions off, so a read takes the end color at once. */
async function openUserInvalidFields(page: Page, testPage: string) {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="invalid-focus-section"] [data-invalid-ring]');
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
}

/** A submit attempt: it turns the required, empty fields :user-invalid. */
async function attemptSubmit(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll<HTMLFormElement>('[data-testid="invalid-focus-section"] form[data-user-invalid-form]').forEach((form) => form.requestSubmit());
    (document.activeElement as HTMLElement | null)?.blur();
  });
}

test.describe('field edges, :user-invalid', () => {
  test.use({ sections: ['InvalidFieldFocusFixtures'] });

  for (const [mode, where] of Object.entries(SURFACE_MODES)) {
    test(`a field the user has left invalid shows its edge and its danger line at 3:1 on ${where} (${mode})`, async ({ page, testPage }) => {
      const at = USER_INVALID_AT[mode as keyof typeof USER_INVALID_AT];
      await openUserInvalidFields(page, testPage);
      await attemptSubmit(page);
      const readings = await page.evaluate(readFieldEdges, { selector: userInvalidFields(at), probes: LINE_PROBES });

      // four controls in each appearance, outline and filled, each one :user-invalid alone
      for (const variant of ['outline', 'filled'] as const) {
        expect(readings.filter(r => r.variant === variant).length, `${variant} fields`).toBeGreaterThanOrEqual(36);
        expect(readings.filter(r => r.variant === variant && r.readOnly).length, `read-only ${variant} fields`).toBeGreaterThanOrEqual(9);
      }
      expect(readings.filter(r => r.kind !== 'user-invalid')).toEqual([]);
      expect(faintEdges(readings)).toEqual([]);
    });

    // Required, empty and untouched, a field is not :user-invalid yet, so it is its own valid twin.
    test(`a field the user has left invalid shows it by its line on ${where}, apart from its look before (${mode})`, async ({ page, testPage }) => {
      const at = USER_INVALID_AT[mode as keyof typeof USER_INVALID_AT];
      const selector = userInvalidFields(at);
      await openUserInvalidFields(page, testPage);
      const before = await page.evaluate(readFieldEdges, { selector, probes: LINE_PROBES });
      await attemptSubmit(page);
      const after = await page.evaluate(readFieldEdges, { selector, probes: LINE_PROBES });

      // four controls in each appearance: untouched before, each one :user-invalid alone after
      for (const variant of ['outline', 'filled'] as const) {
        expect(after.filter(r => r.variant === variant).length, `${variant} fields`).toBeGreaterThanOrEqual(36);
        expect(after.filter(r => r.variant === variant && r.readOnly).length, `read-only ${variant} fields`).toBeGreaterThanOrEqual(9);
      }
      expect(before.filter(r => r.kind.endsWith('invalid')).map(r => r.id), 'invalid before the submit attempt').toEqual([]);
      expect(after.filter(r => r.kind !== 'user-invalid').map(r => r.id), 'not :user-invalid after it').toEqual([]);
      const beforeByKey = new Map(before.map(r => [r.key, r]));
      expect(faintInvalidCues(after, r => beforeByKey.get(r.key))).toEqual([]);
    });
  }
});
