import { test, expect, getBg, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CheckedToggleFixtures', 'FillToggleFixtures', 'ProgressContrastFixtures'] });

// A checked Checkbox, Radio or Switch has to stay readable in every variant and appearance, on a
// light and on a dark page: the mark against its box, and the box against the page. Two bugs hid
// here. A `ghost` Checkbox kept a `filled` wrapper, so it drew a white mark on a white box.
// And a checked `outline` or `ghost` box took its page-colored fill as border color, which
// left the mark floating with no box around it (a Switch kept that bug longer: its thumb showed
// as a lone dot with no track). For a Switch the box is the track and the mark is the thumb.
//
// 3:1 is the WCAG minimum for the parts of a control that are needed to identify its state.

const MIN_CONTRAST = 3;

// `card` is a Card on the light page, `raised` a Card on the dark page (one step lighter than the
// page since 1.8.2): the four surfaces of status-marks.spec.ts
const SCHEMES = ['light', 'card', 'dark', 'raised'] as const;
const SURFACE = { light: 'light page', card: 'light Card', dark: 'dark page', raised: 'dark Card' } as const;
const VARIANTS = ['filled', 'outline', 'ghost'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const KINDS = ['checkbox', 'indeterminate', 'radio', 'switch'] as const;

// The secondary and danger fills sat under 3:1 on a dark Card (2.8 and 2.7:1) and were pinned
// here; they read 3.03 and 3.76:1 since the system review (measured 2026-12-25 on 1f9c88f6), so
// every box is held to 3:1 again.

type Measured = {
  /** how many overlay marks are visible (the check, the dash, the dot or the thumb): exactly one */
  marks: number;
  /** the visible mark against the fill of its box */
  markVsBox: number;
  /** the box against the page: its fill or its border, whichever stands out more */
  boxVsPage: number;
};

/** Contrast of every checked-toggle fixture (or, with `unchecked-toggle-`, of every unchecked one),
 *  keyed by its id (`checkbox-light-ghost-primary`). */
async function measureToggles(page: Page, prefix = 'checked-toggle-'): Promise<Record<string, Measured>> {
  return page.evaluate((prefix) => {
    // a canvas resolves any CSS color (oklch, light-dark, rgb) to sRGB bytes
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    // a translucent color is seen blended with what is under it
    const over = (top: Rgba, under: Rgba): Rgba => [
      top[0] * top[3] + under[0] * (1 - top[3]),
      top[1] * top[3] + under[1] * (1 - top[3]),
      top[2] * top[3] + under[2] * (1 - top[3]),
      1,
    ];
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

    const measured: Record<string, { marks: number; markVsBox: number; boxVsPage: number }> = {};
    for (const input of Array.from(document.querySelectorAll(`input[data-testid^="${prefix}"]`))) {
      const id = input.getAttribute('data-testid')!.replace(prefix, '');
      const scheme = id.split('-')[1];
      const surface = document.querySelector(`[data-testid="checked-toggle-page-${scheme}"]`)!;
      const pageColor = toRgba(getComputedStyle(surface).backgroundColor);

      const style = getComputedStyle(input);
      const fill = over(toRgba(style.backgroundColor), pageColor);
      const border = parseFloat(style.borderTopWidth) > 0
        ? over(toRgba(style.borderTopColor), pageColor)
        : pageColor;

      // the overlays are the input's sibling spans; only the one for the current state is visible
      const marks = Array.from(input.parentElement!.querySelectorAll(':scope > span'))
        .filter((span) => getComputedStyle(span).visibility === 'visible');
      // the check, dash and dot draw in their text color; the Switch thumb is a filled knob
      const markStyle = marks.length > 0 ? getComputedStyle(marks[0]) : null;
      const markColor = markStyle && marks[0].classList.contains('vane-switch-thumb')
        ? markStyle.backgroundColor
        : markStyle?.color;
      const mark = markColor ? over(toRgba(markColor), fill) : fill;

      measured[id] = {
        marks: marks.length,
        markVsBox: contrast(mark, fill),
        boxVsPage: Math.max(contrast(fill, pageColor), contrast(border, pageColor)),
      };
    }
    return measured;
  }, prefix);
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="checked-toggle-page-dark"]');
});

for (const scheme of SCHEMES) {
  for (const variant of VARIANTS) {
    test.describe(`${variant} on the ${SURFACE[scheme]}`, () => {
      test('the mark shows against its box in every appearance', async ({ page }) => {
        const measured = await measureToggles(page);
        const tooFaint: string[] = [];
        for (const appearance of APPEARANCES) {
          for (const kind of KINDS) {
            const id = `${kind}-${scheme}-${variant}-${appearance}`;
            const { marks, markVsBox } = measured[id];
            expect(marks, `${id}: one visible mark`).toBe(1);
            if (markVsBox < MIN_CONTRAST) tooFaint.push(`${id}: ${markVsBox.toFixed(2)}`);
          }
        }
        expect(tooFaint).toEqual([]);
      });

      test('the box shows against the page in every appearance', async ({ page }) => {
        const measured = await measureToggles(page);
        const tooFaint: string[] = [];
        for (const appearance of APPEARANCES) {
          for (const kind of KINDS) {
            const id = `${kind}-${scheme}-${variant}-${appearance}`;
            const { boxVsPage } = measured[id];
            if (boxVsPage < MIN_CONTRAST) tooFaint.push(`${id}: ${boxVsPage.toFixed(2)}`);
          }
        }
        expect(tooFaint).toEqual([]);
      });
    });
  }
}

// An unchecked Checkbox or Radio and an off Switch are shown only by their edge (and the Switch by its
// track and knob). Their gray edge was 1.4:1 on a white Card and on a dark one, and the off track
// of a filled Switch 1.3:1, so an unchecked box in a settings matrix all but vanished (U-10).
const UNCHECKED_KINDS = ['checkbox', 'radio', 'switch'] as const;

for (const scheme of SCHEMES) {
  test(`an unchecked Checkbox, Radio and Switch show their edge on the ${SURFACE[scheme]}`, async ({ page }) => {
    const measured = await measureToggles(page, 'unchecked-toggle-');
    const tooFaint: string[] = [];
    for (const variant of VARIANTS) {
      for (const appearance of APPEARANCES) {
        for (const kind of UNCHECKED_KINDS) {
          const id = `${kind}-${scheme}-${variant}-${appearance}`;
          expect(measured[id], `${id} measured`).toBeDefined();
          const { marks, markVsBox, boxVsPage } = measured[id];
          if (boxVsPage < MIN_CONTRAST) tooFaint.push(`${id} box: ${boxVsPage.toFixed(2)}`);
          // the knob of an off Switch shows which side it is on; a box or a circle shows no mark
          expect(marks, `${id}: visible marks`).toBe(kind === 'switch' ? 1 : 0);
          if (kind === 'switch' && markVsBox < MIN_CONTRAST) tooFaint.push(`${id} knob: ${markVsBox.toFixed(2)}`);
        }
      }
    }
    expect(tooFaint).toEqual([]);
  });
}

test('the three surfaces really differ (light page, dark page, dark Card)', async ({ page }) => {
  const light = await getBg(page.locator('[data-testid="checked-toggle-page-light"]'));
  const dark = await getBg(page.locator('[data-testid="checked-toggle-page-dark"]'));
  const raised = await getBg(page.locator('[data-testid="checked-toggle-page-raised"]'));
  expect(new Set([light, dark, raised]).size).toBe(3);
});

// On a fill. A filled Card (or Alert, or Section) of a color paints the same color as a checked
// toggle of that appearance: an accent box on an accent Card was 1.0:1, an "on" Switch on it a lone
// knob with no track, and a box of another color 1.0 to 1.2:1 on most fills. Every toggle look sits
// in a filled Card of every appearance (fixtures/preference-fixtures.tsx), light and dark.

/** For every toggle on a fill, keyed by its id (`checkbox-light-accent-filled-accent`): the box
 *  against the filled Card it sits in (its fill or its border, whichever stands out more), the mark
 *  against the box, and the visible marks. */
async function measureOnFills(page: Page, prefix: string): Promise<Record<string, Measured>> {
  return page.evaluate((prefix) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [
      top[0] * top[3] + under[0] * (1 - top[3]),
      top[1] * top[3] + under[1] * (1 - top[3]),
      top[2] * top[3] + under[2] * (1 - top[3]),
      1,
    ];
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
    const measured: Record<string, { marks: number; markVsBox: number; boxVsPage: number }> = {};
    for (const input of Array.from(document.querySelectorAll(`input[data-testid^="${prefix}"]`))) {
      const id = input.getAttribute('data-testid')!.replace(prefix, '');
      const card = input.closest('[data-testid^="fill-toggle-surface-"]')!;
      const surface = toRgba(getComputedStyle(card).backgroundColor);
      const style = getComputedStyle(input);
      const fill = over(toRgba(style.backgroundColor), surface);
      const border = parseFloat(style.borderTopWidth) > 0 ? over(toRgba(style.borderTopColor), surface) : surface;
      const marks = Array.from(input.parentElement!.querySelectorAll(':scope > span'))
        .filter((span) => getComputedStyle(span).visibility === 'visible');
      const markStyle = marks.length > 0 ? getComputedStyle(marks[0]) : null;
      const markColor = markStyle && marks[0].classList.contains('vane-switch-thumb') ? markStyle.backgroundColor : markStyle?.color;
      const mark = markColor ? over(toRgba(markColor), fill) : fill;
      measured[id] = {
        marks: marks.length,
        markVsBox: contrast(mark, fill),
        boxVsPage: Math.max(contrast(fill, surface), contrast(border, surface)),
      };
    }
    return measured;
  }, prefix);
}

const FILL_SCHEMES = ['light', 'dark'] as const;
const TOGGLE_LOOKS = [...APPEARANCES.map(a => `filled-${a}`), 'default', 'outline', 'ghost'];

test.describe('toggles on a filled Card', () => {
  test.beforeEach(async ({ page }) => {
    await page.waitForSelector('[data-testid="fill-toggle-surface-dark-info"]');
  });

  for (const scheme of FILL_SCHEMES) {
    test(`a checked box or track shows against every fill, ${scheme}`, async ({ page }) => {
      const measured = await measureOnFills(page, 'fill-toggle-');
      const tooFaint: string[] = [];
      for (const card of APPEARANCES) {
        for (const look of TOGGLE_LOOKS) {
          for (const kind of KINDS) {
            const id = `${kind}-${scheme}-${card}-${look}`;
            expect(measured[id], `${id} measured`).toBeDefined();
            const { marks, markVsBox, boxVsPage } = measured[id];
            expect(marks, `${id}: one visible mark`).toBe(1);
            if (boxVsPage < MIN_CONTRAST) tooFaint.push(`${id} on a ${card} fill: box ${boxVsPage.toFixed(2)}`);
            if (markVsBox < MIN_CONTRAST) tooFaint.push(`${id} on a ${card} fill: mark ${markVsBox.toFixed(2)}`);
          }
        }
      }
      expect(tooFaint).toEqual([]);
    });

    test(`an unchecked box or track shows against every fill, ${scheme}`, async ({ page }) => {
      const measured = await measureOnFills(page, 'fill-untoggle-');
      const tooFaint: string[] = [];
      for (const card of APPEARANCES) {
        for (const look of TOGGLE_LOOKS) {
          for (const kind of UNCHECKED_KINDS) {
            const id = `${kind}-${scheme}-${card}-${look}`;
            expect(measured[id], `${id} measured`).toBeDefined();
            const { boxVsPage } = measured[id];
            if (boxVsPage < MIN_CONTRAST) tooFaint.push(`${id} on a ${card} fill: box ${boxVsPage.toFixed(2)}`);
          }
        }
      }
      expect(tooFaint).toEqual([]);
    });
  }
});

// Progress. The value is where the fill meets the track, so the fill has to stand out from the
// track by 3:1, and from the surface around the bar. In the dark scheme the fill was the filled
// shade of its appearance, 2.3 to 2.9:1 on the neutral track for every appearance but primary; on a
// filled Card of its own color the fill was the Card's color. Checked on the light and dark page, on
// a dark Card and on a filled Card of every appearance.

test.describe('Progress on every surface', () => {
  test.beforeEach(async ({ page }) => {
    await page.waitForSelector('[data-testid="progress-contrast-surface-dark-page"]');
  });

  test('the fill shows against the track and the surface in both schemes, on the page, a Card and every fill', async ({ page }) => {
    const measured = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      type Rgba = [number, number, number, number];
      const toRgba = (color: string): Rgba => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const over = (top: Rgba, under: Rgba): Rgba => [
        top[0] * top[3] + under[0] * (1 - top[3]),
        top[1] * top[3] + under[1] * (1 - top[3]),
        top[2] * top[3] + under[2] * (1 - top[3]),
        1,
      ];
      const luminance = (color: Rgba) => {
        const [r, g, b] = color.slice(0, 3).map((channel) => {
          const c = channel / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: Rgba, b: Rgba) => {
        const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
      };
      const out: Record<string, { fillVsTrack: number; fillVsSurface: number }> = {};
      for (const bar of Array.from(document.querySelectorAll<HTMLElement>('.vane-progress[data-testid^="progress-contrast-"]'))) {
        const id = bar.dataset.testid!.replace('progress-contrast-', '');
        // the nearest surface: the page Section, the Card or the filled Card
        const holder = bar.closest('[data-testid^="progress-contrast-surface-"]')!;
        const surface = toRgba(getComputedStyle(holder).backgroundColor);
        const track = over(toRgba(getComputedStyle(bar).backgroundColor), surface);
        const fill = over(toRgba(getComputedStyle(bar.querySelector('.vane-progress-fill')!).backgroundColor), track);
        out[id] = { fillVsTrack: contrast(fill, track), fillVsSurface: contrast(fill, surface) };
      }
      return out;
    });
    expect(Object.keys(measured).length).toBe(2 * 10 * 9);
    // and against the surface: where the value meets the start of the bar. A Progress on a Card of
    // its own color drew its value in the Card's color, so the empty track read as the value.
    const tooFaint = Object.entries(measured).flatMap(([id, m]) => [
      ...(m.fillVsTrack < MIN_CONTRAST ? [`${id}: fill on track ${m.fillVsTrack}`] : []),
      ...(m.fillVsSurface < MIN_CONTRAST ? [`${id}: fill on its surface ${m.fillVsSurface}`] : []),
    ]);
    expect(tooFaint).toEqual([]);
  });

  // When the system asks for more contrast, the edges of surfaces, fields and toggles reach 3:1, but
  // a Progress kept its light track: the bar was the value on a track that hardly stands out from
  // the page, so a reader who asked for more contrast could not tell an empty bar from no bar, nor
  // where a nearly full one ends. Under `prefers-contrast: more`, in both schemes and every
  // appearance: the value against the track 3:1 on every surface, and the track against the page
  // and a Card 3:1, by its own color or by an edge of at least 1px (a border, an outline or an
  // inset shadow) that reaches 3:1 there.
  test('with more contrast the value meets the track at 3:1, and the track shows on the page and a Card at 3:1', async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' });
    const measured = await page.evaluate(() => {
      // the track fades to its new color like any background: read it where it settles
      document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      type Rgba = [number, number, number, number];
      const toRgba = (color: string): Rgba => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const over = (top: Rgba, under: Rgba): Rgba => [
        top[0] * top[3] + under[0] * (1 - top[3]),
        top[1] * top[3] + under[1] * (1 - top[3]),
        top[2] * top[3] + under[2] * (1 - top[3]),
        1,
      ];
      const luminance = (color: Rgba) => {
        const [r, g, b] = color.slice(0, 3).map((channel) => {
          const c = channel / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: Rgba, b: Rgba) => {
        const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
      };
      /** the layers of a computed box-shadow, split at the commas outside a color function */
      const layers = (value: string) => {
        const out: string[] = [];
        let depth = 0, start = 0;
        for (let i = 0; i < value.length; i++) {
          if (value[i] === '(') depth++;
          else if (value[i] === ')') depth--;
          else if (value[i] === ',' && depth === 0) { out.push(value.slice(start, i).trim()); start = i + 1; }
        }
        out.push(value.slice(start).trim());
        return out.filter((layer) => layer && layer !== 'none');
      };
      /** the colors of the edges the track draws, 1px or wider: its border, its outline, a shadow with a spread */
      const edges = (s: CSSStyleDeclaration): string[] => [
        ...(s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) >= 1 ? [s.borderTopColor] : []),
        ...(s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1 ? [s.outlineColor] : []),
        ...layers(s.boxShadow).flatMap((layer) => {
          const color = layer.match(/^(rgba?|oklch|oklab|lab|lch|color)\([^)]*\)|^#[0-9a-f]+/i)?.[0];
          const lengths = layer.replace(color ?? '', '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
          const spread = lengths[3] ?? 0;
          return color && spread >= 1 ? [color] : [];
        }),
      ];
      const out: Record<string, { fillVsTrack: number; trackVsSurface: number; edgeVsSurface: number }> = {};
      for (const bar of Array.from(document.querySelectorAll<HTMLElement>('.vane-progress[data-testid^="progress-contrast-"]'))) {
        const id = bar.dataset.testid!.replace('progress-contrast-', '');
        const holder = bar.closest('[data-testid^="progress-contrast-surface-"]')!;
        const surface = toRgba(getComputedStyle(holder).backgroundColor);
        const style = getComputedStyle(bar);
        const track = over(toRgba(style.backgroundColor), surface);
        const fill = over(toRgba(getComputedStyle(bar.querySelector('.vane-progress-fill')!).backgroundColor), track);
        const edgeContrasts = edges(style).map((color) => contrast(over(toRgba(color), surface), surface));
        out[id] = {
          fillVsTrack: contrast(fill, track),
          trackVsSurface: contrast(track, surface),
          edgeVsSurface: edgeContrasts.length ? Math.max(...edgeContrasts) : 1,
        };
      }
      return out;
    });
    expect(Object.keys(measured).length).toBe(2 * 10 * 9);
    const tooFaint = Object.entries(measured).flatMap(([id, m]) => {
      const onPageOrCard = /^(light|dark)-(page|card)-/.test(id);
      return [
        ...(m.fillVsTrack < MIN_CONTRAST ? [`${id}: value on the track ${m.fillVsTrack}`] : []),
        ...(onPageOrCard && Math.max(m.trackVsSurface, m.edgeVsSurface) < MIN_CONTRAST
          ? [`${id}: track on its surface ${m.trackVsSurface}, edge ${m.edgeVsSurface}`] : []),
      ];
    });
    expect(tooFaint).toEqual([]);
  });
});
