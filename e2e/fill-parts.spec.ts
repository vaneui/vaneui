import { test, expect, type Page } from './base';
import { decodePng, distance, pixel, type Box, type Image } from './pixels';
import { APP_LOOKS, APP_WAY_NAMES, FILLS } from './fixtures/fill-part-fixtures';

// A part that sits on a fill reads on that fill, not on the page. Every color here is a pixel of a screenshot.

const SCALE = 3;
test.use({ deviceScaleFactor: SCALE });

const MIN = 3;
const MIN_WORDS = 4.5;

type Rgb = number[];
type Paint = { ink: Rgb; ground: Rgb; ratio: number };
type Mark = { part: string; find?: string; min?: number; as: 'glyph' | 'words' | 'picker' | 'bar' | 'top' | 'bottom' | 'start' | 'end' | 'cell' };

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
  'time picker icon': { part: 'time', find: 'input', as: 'picker' },
  'line in a prefix': line('line-prefix', '.vane-row', 'end'),
  'line in a suffix': line('line-suffix', '.vane-row', 'start'),
  'line in a Select prefix': line('line-select', '.vane-row', 'end'),
  'border of the Card': line('card', undefined, 'top'),
  red: line('red', 'div', 'bar'),
  ...Object.fromEntries(['rest', 'invalid', 'disabled', 'readonly', 'readonly-invalid', 'required'].flatMap((state): [string, Mark][] => [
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
  const ground = as === 'start' ? pixel(img, box.x - outside, y) : as === 'end' ? pixel(img, box.x + box.width + outside, y) : as === 'bottom' ? pixel(img, x, box.y + box.height + outside) : pixel(img, x, box.y - outside);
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
        end: { x: r.right - border('inline-end'), y: middleY, width: border('inline-end'), height: 1 },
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

async function openAtRest(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; caret-color: transparent !important; }' });
}

test.beforeEach(({ page, testPage }) => openAtRest(page, testPage));

/** Opens the Modal or Popup of each fill in turn. */
async function inEachOverlay(page: Page, scheme: string, kind: string, read: (surface: string) => Promise<void>, fills = FILLS) {
  for (const fill of fills) {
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
  { name: 'the icon that opens the date picker', marks: ['date picker icon', 'time picker icon'] },
  { name: 'the chevron and sections of read-only fields', marks: ['readonly chevron', 'readonly Select prefix icon', 'readonly Input suffix'] },
];

const PICKER_ICONS = ['date picker icon', 'time picker icon'];
const partsIn = (states: string[]) => states.flatMap(s => [`${s} chevron`, `${s} Select prefix icon`, `${s} Input suffix`]);
const FIELD_MARKS = [...partsIn(['rest', 'invalid']), 'invalid error icon', ...PICKER_ICONS];
const READ_ONLY_MARKS = [...partsIn(['readonly', 'readonly-invalid']), 'readonly-invalid error icon'];
const FIELDS_ON_A_FILL: Array<{ name: string; surfaces: string[] }> = [
  { name: 'a filled field on a filled Card', surfaces: ['filled-on-primary', 'filled-on-warning'] },
  { name: 'a ghost field on a filled Card', surfaces: ['ghost-on'] },
  { name: 'an outline field on a filled Card', surfaces: ['outline-on'] },
  { name: 'a ghost field in an outline Card on a filled one', surfaces: ['ghost-in-card-on'] },
];

/** Where a line in a prefix or suffix sits on a fill: the field's own, or for a ghost field the Card's. */
const SECTION_LINES = ['line in a prefix', 'line in a suffix', 'line in a Select prefix'];
const FIELDS_WITH_LINES: Array<{ name: string; surfaces: string[] }> = [
  { name: 'a filled field on a filled Card', surfaces: ['filled-on-primary', 'filled-on-warning'] },
  { name: 'a ghost field on a filled Card', surfaces: ['ghost-on'] },
];

/** The parts of the fields an app paints itself. */
const REPAINTED_MARKS = [...FIELD_MARKS, 'rest Input prefix icon', 'invalid Input prefix icon'];
const OWN_COLOR_MARKS = ['rest chevron', 'rest Select prefix icon', 'rest Input prefix icon', 'rest Input suffix', 'invalid Input prefix icon', 'invalid error icon'];
const OWN_PART_COLORS: Array<{ name: string; surface: string }> = [
  { name: 'a class on a filled field', surface: 'own-part-classes/filled' },
  { name: 'a class on a ghost field on the page', surface: 'own-part-classes/ghost' },
  { name: 'a class on a ghost field on a filled Card', surface: 'own-part-classes/ghost-on-a-fill' },
  { name: 'a class on an outline field', surface: 'own-part-classes/outline' },
  { name: 'classes for the parts in a ThemeProvider', surface: 'own-part-theme/filled' },
];

const RED = [255, 0, 0];
const OWN_LINES: Array<{ name: string; how: string; color?: Rgb }> = [
  { name: 'a class that sets --border-color', how: 'class', color: RED },
  { name: 'a style that sets --border-color', how: 'style', color: RED },
  { name: 'strongBorder', how: 'strong' },
];
const LINES_IN_A_CARD = ['quote', 'quote in a Col', 'Row borderB', 'Col border'];

const DARK_TEXT_FILLS = ['warning', 'seeded'];
/** The line of a Divider on the other fills: this share of this gray over the fill. */
const KEPT_LINE: Record<string, { ink: Rgb; share: number }> = {
  light: { ink: [255, 255, 255], share: 0.15 },
  dark: { ink: [161, 161, 161], share: 0.35 },
};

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

/** Fainter than the same line on a filled primary surface, by more than an eye sees. */
const fainterThan = (primary: Record<string, Paint>, surface: string, paints: Record<string, Paint>) => Object.entries(paints)
  .filter(([name, { ratio }]) => ratio < Math.min(primary[name].ratio * 0.95, MIN))
  .map(([name, paint]) => `${surface} ${name}: ${shown(paint)}; on primary: ${shown(primary[name])}`);

const field = (page: Page, surface: string, part: string) => page.locator(`[data-surface="${surface}"] [data-part="${part}"] input`);

/** A line 1px thick around the 18 by 14px icon. */
const RING = 60 * SCALE * SCALE;

/** The square around the picker's icon, at the end of the field; Chromium takes the field's direction from its language. */
async function iconBox(input: ReturnType<typeof field>): Promise<{ x: number; y: number; width: number; height: number }> {
  await input.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await input.boundingBox())!;
  const isRtl = await input.evaluate(el => getComputedStyle(el).direction === 'rtl');
  return { x: isRtl ? x + 8 : x + width - 36, y: y + height / 2 - 12, width: 28, height: 24 };
}

/** From the start of the field, over the three parts of its value, to the icon. */
const TABS_TO_ICON = 3;

/** The pixels around the picker's icon that change by 3:1 when Tab goes from the last part of the value to it. */
async function ringAround(page: Page, input: ReturnType<typeof field>): Promise<number> {
  const clip = await iconBox(input);
  const look = async () => decodePng(await page.screenshot({ clip, scale: 'device', caret: 'initial' }));
  await input.focus();
  for (let tab = 1; tab < TABS_TO_ICON; tab++) await page.keyboard.press('Tab');
  const without = await look();
  await page.keyboard.press('Tab');
  const focused = await look();
  let ring = 0;
  for (let py = 0; py < focused.height; py++) {
    for (let px = 0; px < focused.width; px++) if (contrast(pixel(without, px, py), pixel(focused, px, py)) >= MIN) ring++;
  }
  return ring;
}

/** The focus is on the icon when it starts, and the picker is closed when it ends. */
async function expectPickerToOpen(page: Page, input: ReturnType<typeof field>): Promise<void> {
  const isOpen = () => input.evaluate(el => el.matches(':open'));
  const icon = await iconBox(input);
  for (const [how, open] of [
    ['by Enter', () => page.keyboard.press('Enter')],
    ['by a click', () => page.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2)],
  ] as const) {
    await open();
    await expect.poll(isOpen, how).toBe(true);
    // a picker that is still opening loses the key
    await expect.poll(() => page.keyboard.press('Escape').then(isOpen), 'after Escape').toBe(false);
  }
}

const PICKER_PARTS = ['date', 'time'];
const PICKER_FIELDS: Array<{ name: string; section: string; surface: string }> = [
  { name: 'a filled field', section: 'FillFieldFixtures', surface: 'filled' },
  { name: 'a ghost field on a filled Card', section: 'FillFieldOnFillFixtures', surface: 'ghost-on' },
];

for (const scheme of ['light', 'dark']) {
  for (const { name, section, surface: kind } of PICKER_FIELDS) {
    test.describe(`the icon that opens the picker of ${name} (${scheme})`, () => {
      test.use({ sections: [section] });

      test('shows a ring at 3:1 when Tab reaches it, on every fill', async ({ page }) => {
        const off: string[] = [];
        for (const surface of FILLS.map(fill => `${scheme}/${kind}/${fill}`)) {
          for (const part of PICKER_PARTS) {
            const ring = await ringAround(page, field(page, surface, part));
            if (ring < RING) off.push(`${surface} ${part}: ${ring} of ${RING} pixels`);
          }
        }
        expect(off).toEqual([]);
      });

      for (const dir of ['ltr', 'rtl']) {
        test(`opens the picker by Enter and by a click (${dir} page)`, async ({ page }) => {
          await page.evaluate(dir => { document.documentElement.dir = dir; }, dir);
          for (const part of PICKER_PARTS) {
            const input = field(page, `${scheme}/${kind}/danger`, part);
            await input.focus();
            for (let tab = 0; tab < TABS_TO_ICON; tab++) await page.keyboard.press('Tab');
            await expectPickerToOpen(page, input);
          }
        });
      }

      test('shows its ring and opens the picker in a browser that reads right to left', async ({ playwright, testPage }) => {
        test.skip(process.platform !== 'linux', 'LANGUAGE sets the language of the browser on Linux alone');
        const browser = await playwright.chromium.launch({ env: { ...process.env, LANGUAGE: 'ar' } as Record<string, string> });
        const page = await browser.newPage();
        await openAtRest(page, testPage);
        for (const part of PICKER_PARTS) {
          const input = field(page, `${scheme}/${kind}/danger`, part);
          await expect(input).toHaveCSS('direction', 'rtl');
          expect.soft(await ringAround(page, input), `${part}: pixels of the ring`).toBeGreaterThanOrEqual(RING);
          await expectPickerToOpen(page, input);
        }
        await browser.close();
      });

      test('shows itself and its ring in forced colors', async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme as 'light' | 'dark' });
        const off: string[] = [];
        for (const surface of ['primary', 'danger'].map(fill => `${scheme}/${kind}/${fill}`)) {
          off.push(...faint(surface, await paintsOf(page, surface, PICKER_ICONS)));
          const ring = await ringAround(page, field(page, surface, 'date'));
          if (ring < RING) off.push(`${surface}: ${ring} of ${RING} pixels`);
        }
        expect(off).toEqual([]);
      });
    });
  }

  test.describe(`a filled field an app paints itself (${scheme})`, () => {
    test.use({ sections: ['AppFieldFixtures'] });

    for (const way of APP_WAY_NAMES) {
      test(`${way}: its chevron, sections and icons show at 3:1, and words at 4.5:1`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of APP_LOOKS.map(look => `${scheme}/${way}/${look}`)) low.push(...faint(surface, await paintsOf(page, surface, REPAINTED_MARKS)));
        expect(low).toEqual([]);
      });
    }

    for (const { name, surface: kind } of OWN_PART_COLORS) {
      test(`${name} colors the chevron, the sections and the error icon`, async ({ page }) => {
        const { red, ...paints } = await paintsOf(page, `${scheme}/${kind}`, ['red', ...OWN_COLOR_MARKS]);
        const off = Object.entries(paints).filter(([, { ink }]) => !isSame(ink, red.ink)).map(([part, paint]) => `${part}: ${shown(paint)}, not ${red.ink}`);
        expect(off).toEqual([]);
      });
    }
  });

  test.describe(`a filled Card with a line color of its own (${scheme})`, () => {
    test.use({ sections: ['AppLineFixtures'] });

    for (const { name, how, color } of OWN_LINES) {
      test(`${name} colors the quotes and borders in it like its own border`, async ({ page }) => {
        const off: string[] = [];
        for (const surface of FILLS.map(fill => `${scheme}/${how}/${fill}`)) {
          const { 'border of the Card': own, ...lines } = await paintsOf(page, surface, ['border of the Card', ...LINES_IN_A_CARD]);
          const wanted = color ?? own.ink;
          off.push(...Object.entries({ ...lines, 'its own border': own }).filter(([, { ink }]) => !isSame(ink, wanted)).map(([part, paint]) => `${surface} ${part}: ${shown(paint)}, not ${wanted}`));
        }
        expect(off).toEqual([]);
      });
    }
  });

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

    test('a line in a prefix or suffix shows at least as much as a Divider on that fill', async ({ page }) => {
      const low: string[] = [];
      for (const surface of FILLS.map(look => `${scheme}/filled/${look}`)) {
        low.push(...fainterThanADivider(surface, await paintsOf(page, surface, ['divider', ...SECTION_LINES])));
      }
      expect(low).toEqual([]);
    });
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

      test(`${name}, read-only: 3:1, and 4.5:1 for words`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of surfaces.flatMap(s => FILLS.map(fill => `${scheme}/${s}/${fill}`))) {
          low.push(...faint(surface, await paintsOf(page, surface, READ_ONLY_MARKS)));
        }
        expect(low).toEqual([]);
      });
    }

    for (const { name, surfaces } of FIELDS_WITH_LINES) {
      test(`${name}: a line in a prefix or suffix shows at least as much as a Divider on that fill`, async ({ page }) => {
        const low: string[] = [];
        for (const surface of surfaces.flatMap(s => FILLS.map(fill => `${scheme}/${s}/${fill}`))) {
          low.push(...fainterThanADivider(surface, await paintsOf(page, surface, ['divider', ...SECTION_LINES])));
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

    test('the lines on a fill with dark text show at least as much as on a filled primary one', async ({ page }) => {
      const low: string[] = [];
      for (const [kind, marks] of Object.entries({ card: ['divider', ...LINES_IN_A_CARD, 'Table row'], section: ['divider', 'quote'], alert: ['divider', 'quote'] })) {
        const primary = await paintsOf(page, `${scheme}/${kind}/primary`, marks);
        for (const surface of DARK_TEXT_FILLS.map(fill => `${scheme}/${kind}/${fill}`)) low.push(...fainterThan(primary, surface, await paintsOf(page, surface, marks)));
      }
      expect(low).toEqual([]);
    });

    test('the other fills keep the line of a Divider they have', async ({ page }) => {
      const { ink: gray, share } = KEPT_LINE[scheme];
      const off: string[] = [];
      for (const surface of FILLS.filter(fill => !DARK_TEXT_FILLS.includes(fill)).map(fill => `${scheme}/card/${fill}`)) {
        const { divider } = await paintsOf(page, surface, ['divider']);
        const kept = divider.ground.map((v, i) => Math.round(v + (gray[i] - v) * share));
        if (!isSame(divider.ink, kept)) off.push(`${surface}: ${shown(divider)}, not ${kept}`);
      }
      expect(off).toEqual([]);
    });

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

    test('the line of a Divider on a fill with dark text shows at least as much as on a filled primary one', async ({ page }) => {
      const low: string[] = [];
      for (const kind of ['popup', 'filled']) {
        const paints: Record<string, Record<string, Paint>> = {};
        const read = async (surface: string) => { paints[surface] = await paintsOf(page, surface, ['divider']); };
        await inEachOverlay(page, scheme, kind, read, ['primary', ...DARK_TEXT_FILLS]);
        const [primary, ...others] = Object.entries(paints);
        low.push(...others.flatMap(([surface, paint]) => fainterThan(primary[1], surface, paint)));
      }
      expect(low).toEqual([]);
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
