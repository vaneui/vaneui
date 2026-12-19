import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ContrastFixtures'] });

// Contrast sweep. Contrast was checked one combination at a time, each spec added inside the fix
// for the pair that had just failed (filled fills, checked toggles, placeholders, tints), while the
// axe contrast rule stayed off for the whole page. Here axe checks every text node of every
// component that shows text, in every appearance and variant, on the light page, the dark page, a
// dark Card (the raised surface) and inside a filled Card of each appearance
// (fixtures/contrast-fixtures.tsx), against the WCAG text minimum of 4.5:1.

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

// WCAG 1.4.11 asks 3:1 for what identifies a field against what is next to it. A field is found by
// its line, at 3:1 against the surface around it and against its own background, or by its own
// background, at 3:1 against the surface: inside a filled Field no single line color reaches 3:1
// against both the light field and the fill, and the field's own color is what shows it there. An
// invalid field's danger line is its error cue next to the icon and aria-invalid: it keeps 3:1
// against the field's own background wherever the field sits. Read on every outline Input, Textarea
// and Select of the catalogue (plain, with sections, in a Label and in a Field), in every appearance
// and state but disabled (WCAG leaves an inactive control out; read-only is not), on the light page,
// a light Card, the dark page and a dark Card, and on fields the user has left invalid. No known gap
// (the maintainer's decision of 2026-12-19). Checkbox, Radio and Switch draw their edge in a token
// of their own: the checked-toggle spec covers them.
const MIN_EDGE_CONTRAST = 3;

const FIELD_EDGE_MODES = { light: 'the light page', card: 'a light Card', dark: 'the dark page', raised: 'a dark Card' };

type EdgeReading = { id: string; kind: string; around: number | null; own: number | null; field: number };

/** Runs in the page: the edge of each enabled outline field `selector` matches, against the surface
 *  around the field (`around`) and against its own background (`own`), and the field's own
 *  background against that surface (`field`). `kind` is the field's appearance, `invalid`
 *  (aria-invalid) or `user-invalid` (only :user-invalid). */
function readFieldEdges(selector: string): EdgeReading[] {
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
  /** The edge: the border where it has a width and a color, else the first inset ring that
   *  shows (box-shadow layers that are transparent draw nothing). */
  const edgeOf = (el: Element): Rgba | null => {
    const s = getComputedStyle(el);
    if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && toRgba(s.borderTopColor)[3] > 0) return toRgba(s.borderTopColor);
    const layers = s.boxShadow.split(/,(?![^(]*\))/).filter(l => /inset/.test(l));
    return layers.map(l => toRgba(l.match(/[a-z]+\([^)]*\)/)?.[0] ?? 'transparent')).find(c => c[3] > 0) ?? null;
  };
  const out: EdgeReading[] = [];
  const fields = document.querySelectorAll(`:is(${selector}):is(input.vane-input, textarea.vane-textarea, select.vane-select)[data-variant="outline"]`);
  for (const field of Array.from(fields)) {
    const cell = field.closest('[data-cat]');
    if (cell?.getAttribute('data-cat-state') === 'disabled' || field.matches(':disabled')) continue;
    const kind = field.getAttribute('aria-invalid') === 'true' ? 'invalid'
      : field.matches(':user-invalid') ? 'user-invalid'
        : field.getAttribute('data-appearance') ?? '';
    const where = cell?.getAttribute('data-testid') ?? field.getAttribute('data-invalid-ring') ?? '';
    const id = `${where} ${field.tagName.toLowerCase()} (${kind})`;
    const own = surfaceOf(field), around = surfaceOf(field.parentElement);
    const edge = edgeOf(field);
    if (!edge) { out.push({ id, kind, around: null, own: null, field: contrast(own, around) }); continue; }
    out.push({ id, kind, around: contrast(over(edge, own), around), own: contrast(over(edge, own), own), field: contrast(own, around) });
  }
  return out;
}

/** The fields that do not show where they are, or an invalid one whose danger line does not show
 *  on it. */
function faintEdges(readings: EdgeReading[]) {
  const faint: string[] = [];
  for (const { id, kind, around, own, field } of readings) {
    expect(around, `${id} has an edge`).not.toBeNull();
    const byLine = around! >= MIN_EDGE_CONTRAST && own! >= MIN_EDGE_CONTRAST;
    const byBackground = field >= MIN_EDGE_CONTRAST;
    const errorShows = !kind.endsWith('invalid') || own! >= MIN_EDGE_CONTRAST;
    if (!(byLine || byBackground) || !errorShows) {
      faint.push(`${id}: line ${around}:1 against the surface, ${own}:1 against the field; field ${field}:1 against the surface`);
    }
  }
  return faint;
}

test.describe('field edges', () => {
  test.use({ sections: ['CatalogueFixtures'] });

  for (const [mode, where] of Object.entries(FIELD_EDGE_MODES)) {
    test(`an outline field shows its edge at 3:1 on ${where}, by its line or its own background (${mode})`, async ({ page, testPage }) => {
      await page.goto(`${testPage}&catalogue=${mode}`);
      await page.waitForSelector('[data-cat]');
      const readings = await page.evaluate(readFieldEdges, `[data-cat][data-testid^="cat-${mode}-"] *`);

      // every outline field of every field recipe, appearance and enabled state, the invalid ones too
      expect(readings.length).toBeGreaterThan(150);
      expect(readings.filter(r => r.kind === 'invalid').length).toBeGreaterThan(0);
      expect(faintEdges(readings)).toEqual([]);
    });
  }
});

/** The surfaces of the invalid-field fixtures that match the modes above: `<scheme>-<surface>`. */
const USER_INVALID_AT = { light: 'light-page', card: 'light-card', dark: 'dark-page', raised: 'dark-card' };

test.describe('field edges, :user-invalid', () => {
  test.use({ sections: ['InvalidFieldFocusFixtures'] });

  for (const [mode, where] of Object.entries(FIELD_EDGE_MODES)) {
    test(`a field the user has left invalid shows its edge and its danger line at 3:1 on ${where} (${mode})`, async ({ page, testPage }) => {
      const at = USER_INVALID_AT[mode as keyof typeof USER_INVALID_AT];
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="invalid-focus-section"] [data-invalid-ring]');
      // the fields ease their colors; read the end state at once
      await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
      // a submit attempt turns the required, empty fields :user-invalid
      await page.evaluate(() => {
        document.querySelectorAll<HTMLFormElement>('[data-testid="invalid-focus-section"] form[data-user-invalid-form]').forEach((form) => form.requestSubmit());
        (document.activeElement as HTMLElement | null)?.blur();
      });
      const readings = await page.evaluate(readFieldEdges, `[data-invalid-ring^="${at}/user/"]`);

      // an Input, a Textarea and a Select in each appearance, each one :user-invalid alone
      expect(readings.length).toBeGreaterThanOrEqual(27);
      expect(readings.filter(r => r.kind !== 'user-invalid')).toEqual([]);
      expect(faintEdges(readings)).toEqual([]);
    });
  }
});
