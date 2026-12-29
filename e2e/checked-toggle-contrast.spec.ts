import { test, expect, getBg, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CheckedToggleFixtures', 'FillToggleFixtures', 'ProgressContrastFixtures'] });

// The mark against its box (a Switch's thumb, its track), and the box against the page: 3:1 (WCAG).

const MIN_CONTRAST = 3;

// `card` is a Card on the light page, `raised` one on the dark page.
const SCHEMES = ['light', 'card', 'dark', 'raised'] as const;
const SURFACE = { light: 'light page', card: 'light Card', dark: 'dark page', raised: 'dark Card' } as const;
const VARIANTS = ['filled', 'outline', 'ghost'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const KINDS = ['checkbox', 'indeterminate', 'radio', 'switch'] as const;

type Measured = {
  /** how many overlay marks are visible (the check, the dash, the dot or the thumb): exactly one */
  marks: number;
  /** the visible mark against the fill of its box */
  markVsBox: number;
  /** the box against the page: its fill or its border, whichever stands out more */
  boxVsPage: number;
};

/** Keyed by the fixture's id (`checkbox-light-ghost-primary`). `unchecked-toggle-` reads the unchecked ones. */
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

// These are shown only by their edge, and a Switch by its track and knob.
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

// A filled Card paints the color of a checked toggle of its appearance, so the box needs another edge there.

/** Keyed by its id (`checkbox-light-accent-filled-accent`): the box against its Card, and its mark. */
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

// The value is where the fill meets the track, so the fill stands out by 3:1 from both track and surface.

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
    // and against the surface: else the empty track reads as the value on a Card of its color
    const tooFaint = Object.entries(measured).flatMap(([id, m]) => [
      ...(m.fillVsTrack < MIN_CONTRAST ? [`${id}: fill on track ${m.fillVsTrack}`] : []),
      ...(m.fillVsSurface < MIN_CONTRAST ? [`${id}: fill on its surface ${m.fillVsSurface}`] : []),
    ]);
    expect(tooFaint).toEqual([]);
  });

  // With more contrast an empty bar must differ from no bar, so the track shows too, by its color or a 1px edge.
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
