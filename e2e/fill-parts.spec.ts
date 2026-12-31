import { test, expect, type Page } from './base';
import { decodePng, distance, pixel, type Box, type Image } from './pixels';
import { FILLS } from './fixtures/fill-part-fixtures';

// A part that sits on a fill reads on that fill, not on the page. Every color here is a pixel of a screenshot.

const SCALE = 3;
test.use({ deviceScaleFactor: SCALE });

const MIN = 3;
const MIN_WORDS = 4.5;

type Rgb = number[];
type Paint = { ink: Rgb; ground: Rgb; ratio: number };
type Mark = { part: string; find?: string; min?: number; as: 'glyph' | 'words' | 'picker' | 'bar' | 'top' | 'bottom' | 'start' | 'cell' };

const line = (part: string, find: string | undefined, as: Mark['as']): Mark => ({ part, find, as });

const MARKS: Record<string, Mark> = {
  divider: line('divider', '.vane-divider', 'bar'),
  'danger divider': line('divider-danger', '.vane-divider', 'bar'),
  quote: line('quote', '.vane-blockquote', 'start'),
  'quote in a Col': line('quote-in-col', '.vane-blockquote', 'start'),
  'danger quote': line('quote-danger', '.vane-blockquote', 'start'),
  'quote in an outline Card': line('quote-in-card', '.vane-blockquote', 'start'),
  'Row borderB': line('row-border', '.vane-row', 'bottom'),
  'Row borderB in an outline Card': line('row-in-card', '.vane-row', 'bottom'),
  'Col border': line('col-border', '.vane-col', 'top'),
  'header borderB': line('header', undefined, 'bottom'),
  'footer borderT': line('footer', undefined, 'top'),
  'Table row': line('table', 'td', 'cell'),
  'Accordion row': line('accordion', 'details:nth-of-type(2)', 'top'),
  'Kbd border': line('kbd', '.vane-kbd', 'top'),
  'Code border': line('code', '.vane-code', 'top'),
  'Breadcrumb chevron': { part: 'breadcrumb', find: '.vane-breadcrumb-separator', as: 'glyph' },
  'Breadcrumb slash': { part: 'breadcrumb-text', find: '.vane-breadcrumb-separator', as: 'words' },
  'Breadcrumb chevron in an outline Card': { part: 'breadcrumb-in-card', find: '.vane-breadcrumb-separator', as: 'glyph' },
  'Accordion chevron': { part: 'accordion', find: 'svg', as: 'glyph' },
  'MenuItem icon': { part: 'menu-item', find: 'svg', as: 'glyph' },
  'ghost Button icon': { part: 'ghost-button', find: 'svg', as: 'glyph' },
  'close button': { part: 'close', find: 'svg', as: 'glyph' },
  'close button in two Rows': { part: 'close-in-rows', find: 'svg', as: 'glyph' },
  'page above a disabled Select': line('select-disabled', 'select', 'bar'),
  'date picker icon': { part: 'date', find: 'input', as: 'picker' },
  ...Object.fromEntries(['rest', 'invalid', 'disabled', 'readonly', 'required'].flatMap((state): [string, Mark][] => [
    [`${state} chevron`, { part: `select-${state}`, find: '.vane-select-chevron svg', as: 'glyph' }],
    [`${state} Select prefix icon`, { part: `select-${state}`, find: '.vane-input-section svg', as: 'glyph' }],
    [`${state} Input prefix icon`, { part: `input-${state}`, find: '.vane-input-section svg', as: 'glyph' }],
    [`${state} Input suffix`, { part: `input-${state}`, find: '.vane-input-section:last-child', as: 'words', min: MIN_WORDS }],
    [`${state} error icon`, { part: `input-${state}`, find: '.vane-input-error-icon svg', as: 'glyph' }],
  ])),
};

const luminance = (color: Rgb) => {
  const [r, g, b] = color.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The two commonest colors in the box: a smoothed edge pixel would read as an ink of its own. */
function glyphPaint(img: Image, box: Box): Paint {
  const counts = new Map<string, number>();
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      const key = pixel(img, x, y).join();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const [ground, ink = ground] = [...counts].sort((a, b) => b[1] - a[1]).map(([key]) => key.split(',').map(Number));
  return { ink, ground, ratio: contrast(ink, ground) };
}

/** The middle of the line, and the surface 2px outside it. */
function linePaint(img: Image, box: Box, as: Mark['as']): Paint {
  const [x, y] = [box.x + (box.width >> 1), box.y + (box.height >> 1)];
  const outside = 2 * SCALE;
  const ink = pixel(img, x, y);
  const ground = as === 'start' ? pixel(img, box.x - outside, y) : as === 'bottom' ? pixel(img, x, box.y + box.height + outside) : pixel(img, x, box.y - outside);
  return { ink, ground, ratio: contrast(ink, ground) };
}

/** What the named marks of a surface paint, all read from one screenshot of it. */
async function paintsOf(page: Page, surface: string, names: string[]): Promise<Record<string, Paint>> {
  const root = page.locator(`[data-surface="${surface}"]`);
  await root.scrollIntoViewIfNeeded();
  const { clip, boxes } = await root.evaluate((root, marks) => {
    const whole = root.getBoundingClientRect();
    const clip = { x: Math.floor(whole.x), y: Math.floor(whole.y), width: Math.ceil(whole.width) + 1, height: Math.ceil(whole.height) + 1 };
    const boxes = marks.map(({ part, find, as }) => {
      const cell = root.querySelector(`[data-part="${part}"]`);
      const target = find ? cell?.querySelector(find) : cell;
      if (!target) throw new Error(`${part} ${find ?? ''} is not drawn`);
      const words = document.createRange();
      words.selectNodeContents(target);
      const r = (as === 'words' ? words : target).getBoundingClientRect();
      const border = (side: string) => parseFloat(getComputedStyle(target).getPropertyValue(`border-${side}-width`));
      const [middleX, middleY] = [r.x + r.width / 2, r.y + r.height / 2];
      const box = {
        glyph: r, words: r, bar: r,
        picker: { x: r.right - 32, y: middleY - 10, width: 24, height: 20 },
        start: { x: r.x, y: middleY, width: border('inline-start'), height: 1 },
        top: { x: middleX, y: r.y, width: 1, height: border('top') },
        bottom: { x: middleX, y: r.bottom - border('bottom'), width: 1, height: border('bottom') },
        // collapsed borders lie across the edge of the cell
        cell: { x: middleX, y: r.bottom - border('bottom') / 2, width: 1, height: border('bottom') },
      }[as];
      return { x: box.x - clip.x, y: box.y - clip.y, width: box.width, height: box.height };
    });
    return { clip, boxes };
  }, names.map(name => MARKS[name]));
  // a hidden caret restyles the whole page for each picture
  const img = decodePng(await page.screenshot({ clip, scale: 'device', caret: 'initial' }));
  return Object.fromEntries(names.map((name, i) => {
    const { as } = MARKS[name];
    const [x, y, width, height] = [boxes[i].x, boxes[i].y, boxes[i].width, boxes[i].height].map(v => Math.round(v * SCALE));
    const isGlyph = as === 'glyph' || as === 'words' || as === 'picker';
    return [name, isGlyph ? glyphPaint(img, { x, y, width, height }) : linePaint(img, { x, y, width, height }, as)];
  }));
}

const shown = ({ ink, ground, ratio }: Paint) => `${ratio.toFixed(2)}:1, ${ink} on ${ground}`;

/** Glyphs under 3:1 and words under 4.5:1, by surface. */
const faint = (surface: string, paints: Record<string, Paint>) => Object.entries(paints)
  .filter(([name, { ratio }]) => ratio < (MARKS[name].min ?? MIN))
  .map(([name, paint]) => `${surface} ${name}: ${shown(paint)}`);

const isSame = (a: Rgb, b: Rgb) => distance(a, b) <= 3;

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; caret-color: transparent !important; }' });
});

/** Opens the Modal or Popup of each fill in turn. */
async function inEachOverlay(page: Page, scheme: string, kind: string, read: (surface: string) => Promise<void>) {
  for (const fill of FILLS) {
    const surface = `${scheme}/${kind}/${fill}`;
    const overlay = page.locator(`[data-surface="${surface}"]`);
    await page.locator(`[data-open="${surface}"]`).click();
    await expect(overlay).toBeVisible();
    await page.mouse.move(1, 1);
    await read(surface);
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
  }
}

const CLOSE_BUTTONS: Array<{ name: string; kind: string; marks: string[] }> = [
  { name: 'without props in a filled Modal', kind: 'filled', marks: ['close button', 'close button in two Rows'] },
  { name: 'with an appearance in a filled Modal', kind: 'filled-danger', marks: ['close button'] },
  { name: 'in a filled ModalHeader of a plain Modal', kind: 'header', marks: ['close button'] },
  { name: 'that is filled, in a plain Modal', kind: 'close-filled', marks: ['close button'] },
  { name: 'that is ghost, in a filled Modal', kind: 'filled-ghost', marks: ['close button'] },
  { name: 'in an outline Card in a filled Modal', kind: 'filled-card', marks: ['close button'] },
];

const FILLED_FIELDS: Array<{ name: string; marks: string[] }> = [
  { name: 'the chevron of an invalid Select, by its prop and by :user-invalid', marks: ['invalid chevron', 'required chevron'] },
  { name: 'the prefix and suffix, valid and invalid', marks: ['rest', 'invalid'].flatMap(s => [`${s} Select prefix icon`, `${s} Input prefix icon`, `${s} Input suffix`]) },
  { name: 'the error icon of an Input', marks: ['invalid error icon'] },
  { name: 'the icon that opens the date picker', marks: ['date picker icon'] },
  { name: 'the chevron and sections of read-only fields', marks: ['readonly chevron', 'readonly Select prefix icon', 'readonly Input suffix'] },
];

const FIELD_MARKS = ['rest', 'invalid'].flatMap(s => [`${s} chevron`, `${s} Select prefix icon`, `${s} Input suffix`]).concat('invalid error icon', 'date picker icon');
const FIELDS_ON_A_FILL: Array<{ name: string; surfaces: string[] }> = [
  { name: 'a filled field on a filled Card', surfaces: ['filled-on-primary', 'filled-on-warning'] },
  { name: 'a ghost field on a filled Card', surfaces: ['ghost-on'] },
  { name: 'an outline field on a filled Card', surfaces: ['outline-on'] },
  { name: 'a ghost field in an outline Card on a filled one', surfaces: ['ghost-in-card-on'] },
];

const GLYPHS_ON_A_FILL: Array<{ name: string; marks: string[] }> = [
  { name: 'the separators of a Breadcrumb', marks: ['Breadcrumb chevron', 'Breadcrumb slash'] },
  { name: 'the separators of a Breadcrumb in an outline Card', marks: ['Breadcrumb chevron in an outline Card'] },
  { name: 'the chevron of an Accordion and the icons of a MenuItem and a ghost Button', marks: ['Accordion chevron', 'MenuItem icon', 'ghost Button icon'] },
];

/** Lines that show at least as much as a Divider on the same surface. */
const LINES_ON_A_FILL: Array<{ name: string; surface: string; marks: string[] }> = [
  { name: 'the border of a Row and of a Col', surface: 'card', marks: ['Row borderB', 'Col border'] },
  { name: 'the borders of a CardHeader and a CardFooter', surface: 'card-parts', marks: ['header borderB', 'footer borderT'] },
  { name: 'the lines of a Table and a ghost Accordion and the border of a Kbd and a Code', surface: 'card', marks: ['Table row', 'Accordion row', 'Kbd border', 'Code border'] },
];

function fainterThanADivider(surface: string, { divider, ...lines }: Record<string, Paint>) {
  return Object.entries(lines).filter(([, { ratio }]) => ratio < divider.ratio - 0.02)
    .map(([name, paint]) => `${surface} ${name}: ${shown(paint)}; the Divider: ${shown(divider)}`);
}

function unlikeADivider(surface: string, { divider, ...quotes }: Record<string, Paint>) {
  return Object.entries(quotes).filter(([, { ink }]) => !isSame(ink, divider.ink))
    .map(([name, paint]) => `${surface} ${name}: ${shown(paint)}; the Divider: ${shown(divider)}`);
}

for (const scheme of ['light', 'dark']) {
  test.describe(`a close button (${scheme})`, () => {
    test.use({ sections: ['FillOverlayFixtures'] });

    for (const { name, kind, marks } of CLOSE_BUTTONS) {
      test(`${name} shows at 3:1, at rest, hovered and pressed`, async ({ page }) => {
        const low: string[] = [];
        await inEachOverlay(page, scheme, kind, async surface => {
          low.push(...faint(surface, await paintsOf(page, surface, marks)));
          await page.locator(`[data-surface="${surface}"] [data-part="close"] button`).hover();
          low.push(...faint(`${surface} hovered`, await paintsOf(page, surface, ['close button'])));
          await page.mouse.down();
          low.push(...faint(`${surface} pressed`, await paintsOf(page, surface, ['close button'])));
          await page.mouse.move(1, 1);
          await page.mouse.up();
        });
        expect(low).toEqual([]);
      });
    }
  });

  test.describe(`a filled field of every appearance (${scheme})`, () => {
    test.use({ sections: ['FillFieldFixtures'] });

    test('the chevron of a Select shows at 3:1, at rest, hovered and focused', async ({ page }) => {
      const low: string[] = [];
      for (const look of FILLS) {
        const surface = `${scheme}/filled/${look}`;
        const select = page.locator(`[data-surface="${surface}"] [data-part="select-rest"] select`);
        low.push(...faint(surface, await paintsOf(page, surface, ['rest chevron'])));
        await select.hover();
        low.push(...faint(`${surface} hovered`, await paintsOf(page, surface, ['rest chevron'])));
        await page.mouse.move(1, 1);
        await select.focus();
        low.push(...faint(`${surface} focused`, await paintsOf(page, surface, ['rest chevron'])));
      }
      expect(low).toEqual([]);
    });

    test('the chevron of a disabled Select is the enabled one at half strength, like the field around it', async ({ page }) => {
      const off: string[] = [];
      for (const look of FILLS) {
        const surface = `${scheme}/filled/${look}`;
        const paints = await paintsOf(page, surface, ['rest chevron', 'disabled chevron', 'page above a disabled Select']);
        const behind = paints['page above a disabled Select'].ground;
        const { ink, ground } = paints['rest chevron'];
        const half = (color: Rgb) => color.map((v, i) => Math.round((v + behind[i]) / 2));
        const dimmed = paints['disabled chevron'];
        if (!isSame(dimmed.ink, half(ink)) || !isSame(dimmed.ground, half(ground))) off.push(`${surface}: ${shown(dimmed)}, not ${half(ink)} on ${half(ground)}`);
      }
      expect(off).toEqual([]);
    });

    for (const { name, marks } of FILLED_FIELDS) {
      test(`${name}: 3:1, and 4.5:1 for words`, async ({ page }) => {
        await page.locator('form').evaluateAll(forms => forms.forEach(form => (form as HTMLFormElement).requestSubmit()));
        const low: string[] = [];
        for (const look of FILLS) low.push(...faint(`${scheme}/filled/${look}`, await paintsOf(page, `${scheme}/filled/${look}`, marks)));
        expect(low).toEqual([]);
      });
    }
  });

  test.describe(`the chevron, sections and icons of a field (${scheme})`, () => {
    test.use({ sections: ['FillFieldOnFillFixtures'] });

    for (const { name, surfaces } of FIELDS_ON_A_FILL) {
      test(`${name}: 3:1, and 4.5:1 for words`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of surfaces.flatMap(s => FILLS.map(fill => `${scheme}/${s}/${fill}`))) {
          low.push(...faint(surface, await paintsOf(page, surface, FIELD_MARKS)));
        }
        expect(low).toEqual([]);
      });
    }
  });

  test.describe(`the line of a Blockquote (${scheme})`, () => {
    test.use({ sections: ['FillPartFixtures'] });

    test('is the line of a Divider on a filled Card, Section and Alert, also in a Col', async ({ page }) => {
      const off: string[] = [];
      for (const surface of ['card', 'section', 'alert'].flatMap(s => FILLS.map(fill => `${scheme}/${s}/${fill}`))) {
        off.push(...unlikeADivider(surface, await paintsOf(page, surface, ['divider', 'quote', 'quote in a Col'])));
      }
      expect(off).toEqual([]);
    });

    test('with an appearance is the line of a Divider with that appearance on a filled Card', async ({ page }) => {
      const off: string[] = [];
      for (const surface of FILLS.map(fill => `${scheme}/card/${fill}`)) {
        const { 'danger divider': divider, 'danger quote': quote } = await paintsOf(page, surface, ['danger divider', 'danger quote']);
        off.push(...unlikeADivider(surface, { divider, 'danger quote': quote }));
      }
      expect(off).toEqual([]);
    });
  });

  test.describe(`on a filled Card of every appearance (${scheme})`, () => {
    test.use({ sections: ['FillPartFixtures'] });

    for (const { name, marks } of GLYPHS_ON_A_FILL) {
      test(`${name} show at 3:1`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of FILLS.map(fill => `${scheme}/card/${fill}`)) low.push(...faint(surface, await paintsOf(page, surface, marks)));
        expect(low).toEqual([]);
      });
    }

    for (const { name, surface: kind, marks } of LINES_ON_A_FILL) {
      test(`${name} show at least as much as a Divider`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of FILLS.map(fill => `${scheme}/${kind}/${fill}`)) {
          low.push(...fainterThanADivider(surface, await paintsOf(page, surface, ['divider', ...marks])));
        }
        expect(low).toEqual([]);
      });
    }

    test('an outline Card on it draws a quote and a border in the colors they have in a Card on the page', async ({ page }) => {
      const names = ['quote in an outline Card', 'Row borderB in an outline Card'];
      const plain = await paintsOf(page, `${scheme}/plain`, names);
      const off: string[] = [];
      for (const surface of FILLS.map(fill => `${scheme}/card/${fill}`)) {
        const paints = await paintsOf(page, surface, names);
        off.push(...names.filter(name => !isSame(paints[name].ink, plain[name].ink)).map(name => `${surface} ${name}: ${shown(paints[name])}`));
      }
      for (const name of names) expect(plain[name].ratio, `${name} on the page`).toBeGreaterThan(1.1);
      expect(off).toEqual([]);
    });
  });

  test.describe(`the lines in a filled Modal or Popup (${scheme})`, () => {
    test.use({ sections: ['FillOverlayFixtures'] });

    test('the line of a Blockquote is the line of a Divider, also in a Col', async ({ page }) => {
      const off: string[] = [];
      for (const kind of ['popup', 'filled']) {
        await inEachOverlay(page, scheme, kind, async surface => {
          off.push(...unlikeADivider(surface, await paintsOf(page, surface, ['divider', 'quote', 'quote in a Col'])));
        });
      }
      expect(off).toEqual([]);
    });

    test('the borders of a ModalHeader and a ModalFooter show at least as much as a Divider', async ({ page }) => {
      const low: string[] = [];
      await inEachOverlay(page, scheme, 'filled', async surface => {
        low.push(...fainterThanADivider(surface, await paintsOf(page, surface, ['divider', 'header borderB', 'footer borderT'])));
      });
      expect(low).toEqual([]);
    });
  });
}
