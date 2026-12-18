import { inflateSync } from 'node:zlib';
import { test, expect, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ForcedColorFixtures'], viewport: { width: 1280, height: 900 } });

// Forced colors (a Windows contrast theme, `forced-colors: active`). The browser paints every
// color in the user's few system colors and drops box-shadows and gradient backgrounds. Whatever
// the library draws with a background color, a shadow or a gradient is gone: a selected segment,
// the knob of a Switch, a Progress value, the inset ring that is the only edge of a field or a
// button, a field's focus halo, the indicator bars of a NavLink, a Badge dot, a Divider. A state
// drawn that way leaves the two states of a control looking the same.
//
// Every check reads the pixels the user sees, on a light and on a dark page, with a light and a
// dark system palette: the two states of a control differ, every control shows its edge, focus
// shows, and the marks that carry meaning keep their ink.
//
// Element screenshots only, each inside the viewport: a full-page capture resizes the page's
// metrics, which drops the forced-colors emulation in Chromium. `paints forced colors` guards it.

const PALETTES = ['light', 'dark'] as const;
const SCHEMES = ['light', 'dark'] as const;

type Image = { width: number; height: number; data: Uint8Array };

/** Decodes an 8-bit RGB or RGBA PNG (what Playwright writes) into RGBA pixels. */
function decodePng(png: Buffer): Image {
  let pos = 8;
  let width = 0, height = 0, colorType = 0;
  const idat: Buffer[] = [];
  while (pos < png.length) {
    const length = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const chunk = png.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') { width = chunk.readUInt32BE(0); height = chunk.readUInt32BE(4); colorType = chunk[9]; }
    if (type === 'IDAT') idat.push(chunk);
    pos += 12 + length;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0, i = 0; y < height; y++) {
    const filter = raw[i++];
    const line = new Uint8Array(raw.subarray(i, i + stride));
    i += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      if (filter === 1) line[x] = (line[x] + a) & 255;
      else if (filter === 2) line[x] = (line[x] + b) & 255;
      else if (filter === 3) line[x] = (line[x] + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        line[x] = (line[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
    }
    for (let x = 0; x < width; x++) {
      out.set([line[x * bpp], line[x * bpp + 1], line[x * bpp + 2], 255], (y * width + x) * 4);
    }
    prev = line;
  }
  return { width, height, data: out };
}

const pixel = (img: Image, x: number, y: number) => {
  const i = (Math.min(img.height - 1, Math.max(0, y)) * img.width + Math.min(img.width - 1, Math.max(0, x))) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
};
const distance = (a: number[], b: number[]) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

async function shot(locator: Locator): Promise<Image> {
  return decodePng(await locator.screenshot({ animations: 'disabled' }));
}

/** Pixels that differ between two images of the same size; Infinity when the sizes differ (the
 *  state changed the layout, which shows). */
function changedPixels(a: Image, b: Image): number {
  if (a.width !== b.width || a.height !== b.height) return Infinity;
  let changed = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])) > 32) changed++;
  }
  return changed;
}

type Box = { x: number; y: number; width: number; height: number };

/** The box of `target` inside `cell`, in the cell screenshot's pixels: every pixel the target
 *  touches, so a 1px edge at a fractional position is inside it. */
async function boxIn(cell: Locator, target: Locator): Promise<Box> {
  const [c, t] = [await cell.boundingBox(), await target.boundingBox()];
  const x = Math.floor(t!.x - c!.x), y = Math.floor(t!.y - c!.y);
  return { x, y, width: Math.ceil(t!.x + t!.width - c!.x) - x, height: Math.ceil(t!.y + t!.height - c!.y) - y };
}

/** The element a cell measures: the one marked data-fc-target, else the cell's first element. */
async function targetOf(cell: Locator): Promise<Locator> {
  const marked = cell.locator('[data-fc-target]');
  return (await marked.count()) ? marked.first() : cell.locator(':scope > *').first();
}

/** Share of pixels in `box` that are ink (differ from the page color `paper`). */
function inkShare(img: Image, box: Box, paper: number[]): number {
  let ink = 0, all = 0;
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) {
      all++;
      if (distance(pixel(img, x, y), paper) > 64) ink++;
    }
  }
  return all ? ink / all : 0;
}

/** For each side of `box`, the share of the middle half of that side with ink on one of the pixel
 *  lines at the edge: the three just inside it and two outside (an outline drawn at offset 0), since
 *  a screenshot starts on a whole pixel and the box may not (corners are left out: they follow the
 *  radius). */
function edgeInk(img: Image, box: Box, paper: number[]): Record<'top' | 'right' | 'bottom' | 'left', number> {
  const side = (points: Array<[number, number][]>) =>
    points.filter(line => line.some(([x, y]) => distance(pixel(img, x, y), paper) > 64)).length / points.length;
  const xs = Array.from({ length: Math.max(1, Math.round(box.width / 2)) }, (_, i) => box.x + Math.round(box.width / 4) + i);
  const ys = Array.from({ length: Math.max(1, Math.round(box.height / 2)) }, (_, i) => box.y + Math.round(box.height / 4) + i);
  const r = box.x + box.width - 1, b = box.y + box.height - 1;
  return {
    top: side(xs.map(x => [-2, -1, 0, 1, 2].map(d => [x, box.y + d] as [number, number]))),
    bottom: side(xs.map(x => [-2, -1, 0, 1, 2].map(d => [x, b - d] as [number, number]))),
    left: side(ys.map(y => [-2, -1, 0, 1, 2].map(d => [box.x + d, y] as [number, number]))),
    right: side(ys.map(y => [-2, -1, 0, 1, 2].map(d => [r - d, y] as [number, number]))),
  };
}

/** The names of the fixtures of one kind (`pair`, `edge`, `focus`, `ink`) on one page. */
async function names(page: Page, scheme: string, kind: string): Promise<string[]> {
  return page.evaluate(([scheme, kind]) => {
    const prefix = `fc-${scheme}-${kind}-`;
    const found = Array.from(document.querySelectorAll(`[data-testid^="${prefix}"]`), el => el.getAttribute('data-testid')!.slice(prefix.length));
    return [...new Set(found.map(name => kind === 'pair' ? name.replace(/-(on|off)$/, '') : name))];
  }, [scheme, kind]);
}

for (const palette of PALETTES) {
  test.describe(`forced colors with the ${palette} system palette`, () => {
    // each sweep takes a few hundred element screenshots
    test.describe.configure({ timeout: 180_000 });
    test.beforeEach(async ({ page, testPage }) => {
      await page.emulateMedia({ forcedColors: 'active', colorScheme: palette });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="fc-page-dark"]');
    });

    test.afterEach(async ({ page }) => {
      // a filled Button paints Canvas in forced colors: if it shows its own fill, the
      // emulation was lost and the checks above read normal colors
      const img = await shot(page.locator('[data-testid="fc-light-edge-button-filled"]'));
      const box = await boxIn(page.locator('[data-testid="fc-light-edge-button-filled"]'), page.locator('[data-testid="fc-light-edge-button-filled"] .vane-button'));
      const paper = pixel(img, 0, 0);
      const inside = pixel(img, box.x + 3, box.y + Math.round(box.height / 2));
      expect(distance(inside, paper), 'paints forced colors').toBeLessThan(32);
    });

    test('the two states of every control look different', async ({ page }) => {
      const same: string[] = [];
      for (const scheme of SCHEMES) {
        const pairs = await names(page, scheme, 'pair');
        expect(pairs.length).toBeGreaterThan(25);
        for (const name of pairs) {
          const on = page.getByTestId(`fc-${scheme}-pair-${name}-on`);
          const off = page.getByTestId(`fc-${scheme}-pair-${name}-off`);
          const changed = changedPixels(await shot(on), await shot(off));
          // a state is shown by more than a change of text weight: at least 8% of the control
          const box = await boxIn(on, await targetOf(on));
          const needed = Math.max(24, 0.08 * box.width * box.height);
          if (changed < needed) same.push(`${scheme} page ${name}: ${changed} of ${Math.round(needed)} pixels`);
        }
      }
      expect(same).toEqual([]);
    });

    test('every control shows its edge', async ({ page }) => {
      const missing: string[] = [];
      for (const scheme of SCHEMES) {
        for (const name of await names(page, scheme, 'edge')) {
          const cell = page.getByTestId(`fc-${scheme}-edge-${name}`);
          const img = await shot(cell);
          const edges = edgeInk(img, await boxIn(cell, await targetOf(cell)), pixel(img, 0, 0));
          const faint = Object.entries(edges).filter(([, share]) => share < 0.9);
          if (faint.length) missing.push(`${scheme} page ${name}: ${faint.map(([s, v]) => `${s} ${v.toFixed(2)}`).join(', ')}`);
        }
      }
      expect(missing).toEqual([]);
    });

    test('keyboard focus shows on every control', async ({ page }) => {
      const hidden: string[] = [];
      for (const scheme of SCHEMES) {
        for (const name of await names(page, scheme, 'focus')) {
          const cell = page.getByTestId(`fc-${scheme}-focus-${name}`);
          const marked = cell.locator('[data-fc-focus]');
          // the focusable element: the marked one, or the first focusable in it (an Accordion's summary)
          const focusable = 'a[href], button, input, select, textarea, summary';
          const el = await marked.evaluate((node, sel) => node.matches(sel), focusable) ? marked : marked.locator(focusable).first();
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          const before = await shot(cell);
          // reach it with the keyboard: focus the stop before it, then Tab
          await el.evaluate(node => {
            const stops = Array.from(document.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary'))
              .filter(s => s.tabIndex >= 0 && s.getClientRects().length > 0 && !(s instanceof HTMLInputElement && s.type === 'radio' && !s.checked && s.name && document.querySelector(`input[type=radio][name="${s.name}"]:checked`)));
            stops[stops.indexOf(node as HTMLElement) - 1]?.focus();
          });
          await page.keyboard.press('Tab');
          expect(await el.evaluate(node => node.matches(':focus-visible')), `${scheme} ${name} has keyboard focus`).toBe(true);
          const after = await shot(cell);
          const box = await boxIn(cell, el);
          const needed = 2 * (box.width + box.height);
          const changed = changedPixels(before, after);
          if (changed < needed) hidden.push(`${scheme} page ${name}: ${changed} of ${needed} pixels`);
        }
      }
      expect(hidden).toEqual([]);
    });

    test('dots, dividers, the Spinner gap, Progress and skeleton placeholders keep their ink', async ({ page }) => {
      const lost: string[] = [];
      for (const scheme of SCHEMES) {
        const cell = (name: string) => page.getByTestId(`fc-${scheme}-${name}`);
        const measure = async (name: string, inner?: string) => {
          const c = cell(name);
          const img = await shot(c);
          const target = inner ? c.locator(inner).first() : await targetOf(c);
          return { img, box: await boxIn(c, target), paper: pixel(img, 0, 0), cell: c };
        };

        // a status dot before the label: ink between the Badge's start and its text
        {
          const { img, box, paper, cell: c } = await measure('ink-badge-dot');
          const text = await boxIn(c, c.locator('.vane-text-run'));
          const dot = { x: box.x + 2, y: box.y + 2, width: Math.max(1, text.x - box.x - 4), height: box.height - 4 };
          const share = inkShare(img, dot, paper);
          // the dot is about a third of the Badge's height, in a box as tall as the Badge
          if (share < 0.08) lost.push(`${scheme} page badge dot: ${share.toFixed(2)}`);
        }
        // a dot-only Badge is the dot
        {
          const { img, box, paper } = await measure('ink-badge-dot-only');
          const share = inkShare(img, box, paper);
          if (share < 0.4) lost.push(`${scheme} page dot-only badge: ${share.toFixed(2)}`);
        }
        // a Divider is a line across its width
        {
          const { img, box, paper } = await measure('ink-divider');
          const line = Math.max(...Array.from({ length: box.height + 2 }, (_, i) => inkShare(img, { x: box.x, y: box.y - 1 + i, width: box.width, height: 1 }, paper)));
          if (line < 0.9) lost.push(`${scheme} page divider: ${line.toFixed(2)}`);
        }
        // a Spinner keeps its gap (the right side at rest), so its turning shows
        for (const [name, inner] of [['ink-spinner', undefined], ['ink-button-loading', '.vane-spinner']] as const) {
          const { img, box, paper } = await measure(name, inner);
          const third = Math.round(box.width / 3);
          const left = inkShare(img, { ...box, width: third }, paper);
          const right = inkShare(img, { ...box, x: box.x + box.width - third, width: third }, paper);
          if (!(left > 0.1 && right < left / 2)) lost.push(`${scheme} page ${name} gap: left ${left.toFixed(2)}, right ${right.toFixed(2)}`);
        }
        // a Progress at 50%: the start of the track is filled, its end is not
        {
          const { img, box, paper } = await measure('ink-progress');
          const middle = Math.round(box.y + box.height / 2);
          const quarter = Math.round(box.width / 4);
          const start = inkShare(img, { x: box.x + 3, y: middle, width: quarter, height: 1 }, paper);
          const end = inkShare(img, { x: box.x + box.width - 3 - quarter, y: middle, width: quarter, height: 1 }, paper);
          if (!(start > 0.8 && end < 0.2)) lost.push(`${scheme} page progress value: start ${start.toFixed(2)}, end ${end.toFixed(2)}`);
        }
        // an indeterminate Progress shows its sliding bar (paused mid-way)
        {
          const c = cell('ink-progress-indeterminate');
          await c.locator('.vane-progress-fill').evaluate(el => el.getAnimations().forEach(a => { a.pause(); a.currentTime = 800; }));
          const img = decodePng(await c.screenshot());
          const box = await boxIn(c, await targetOf(c));
          const share = inkShare(img, { x: box.x + 3, y: Math.round(box.y + box.height / 2), width: box.width - 6, height: 1 }, pixel(img, 0, 0));
          if (share < 0.2) lost.push(`${scheme} page indeterminate progress: ${share.toFixed(2)}`);
        }
        // skeleton shapes stay shapes
        for (const name of ['ink-skeleton-button', 'ink-skeleton-box', 'ink-skeleton-avatar']) {
          const { img, box, paper } = await measure(name);
          const share = inkShare(img, box, paper);
          if (share < 0.5) lost.push(`${scheme} page ${name}: ${share.toFixed(2)}`);
        }
        // a text with nothing in it yet draws one bar
        {
          const { img, box, paper } = await measure('ink-skeleton-empty-text');
          const share = inkShare(img, box, paper);
          if (share < 0.05) lost.push(`${scheme} page empty skeleton text: ${share.toFixed(2)}`);
        }
        // a skeleton text is a bar: letters that rise above it or hang below it do not show
        {
          const high = await measure('skeleton-text-high');
          const low = await measure('skeleton-text-low');
          const bar = inkShare(high.img, high.box, high.paper);
          const letters = changedPixels(high.img, low.img) / (high.box.width * high.box.height);
          if (bar < 0.1) lost.push(`${scheme} page skeleton text bar: ${bar.toFixed(2)}`);
          if (letters > 0.02) lost.push(`${scheme} page skeleton text shows its letters: ${letters.toFixed(3)}`);
        }
      }
      expect(lost).toEqual([]);
    });

    test('a Modal, a Tooltip, a Popup and a Menu show their edge', async ({ page }) => {
      const missing: string[] = [];
      // the system Canvas color, which a floating surface and the page around it both paint
      const canvas = await page.evaluate(() => {
        const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'background: Canvas' }));
        const color = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return color.match(/\d+/g)!.slice(0, 3).map(Number);
      });
      const check = async (name: string, surface: Locator) => {
        await expect(surface).toBeVisible();
        const img = await shot(surface);
        const edges = edgeInk(img, { x: 0, y: 0, width: img.width, height: img.height }, canvas);
        const faint = Object.entries(edges).filter(([, share]) => share < 0.9);
        if (faint.length) missing.push(`${name}: ${faint.map(([s, v]) => `${s} ${v.toFixed(2)}`).join(', ')}`);
      };
      for (const scheme of SCHEMES) {
        await page.getByTestId(`fc-${scheme}-modal-open`).click();
        await check(`${scheme} page Modal`, page.getByTestId(`fc-${scheme}-modal`));
        await page.keyboard.press('Escape');
        await expect(page.getByTestId(`fc-${scheme}-modal`)).toBeHidden();

        const anchor = page.getByTestId(`fc-${scheme}-tooltip-anchor`);
        await anchor.focus();
        await check(`${scheme} page Tooltip`, page.locator('[role="tooltip"]').filter({ hasText: 'Copies the link' }));
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

        await page.getByTestId(`fc-${scheme}-popup-anchor`).click();
        await check(`${scheme} page Popup`, page.getByTestId(`fc-${scheme}-popup`));
        await page.keyboard.press('Escape');

        await page.getByTestId(`fc-${scheme}-menu-anchor`).click();
        await check(`${scheme} page Menu`, page.getByRole('menu').filter({ hasText: 'Duplicate' }));
        await page.keyboard.press('Escape');
      }
      expect(missing).toEqual([]);
    });
  });
}

// The open Select list (a customizable select) marks the option under keyboard focus. Its tint was
// the only cue: 1.09:1 on the list, and nothing at all in forced colors.
for (const forcedColors of ['none', 'active'] as const) {
  test(`the open Select list marks the option under keyboard focus (forced colors ${forcedColors})`, async ({ page, testPage }) => {
    await page.emulateMedia({ forcedColors });
    await page.goto(testPage);
    const select = page.getByTestId('fc-light-select-list');
    await select.waitFor();
    test.skip(!(await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'))), 'needs a customizable select');
    await select.focus();
    await page.keyboard.press('Enter');
    const options = select.locator('option');
    await expect(options.first()).toBeVisible();
    const list = await options.evaluateAll(els => {
      const rects = els.map(e => e.getBoundingClientRect());
      const x = Math.min(...rects.map(r => r.left)), y = Math.min(...rects.map(r => r.top));
      return { x, y, width: Math.max(...rects.map(r => r.right)) - x, height: Math.max(...rects.map(r => r.bottom)) - y, option: { width: rects[0].width, height: rects[0].height } };
    });
    const clip = { x: list.x, y: list.y, width: list.width, height: list.height };
    const before = decodePng(await page.screenshot({ clip }));
    await page.keyboard.press('ArrowDown');
    await expect(options.nth(1)).toBeFocused();
    const after = decodePng(await page.screenshot({ clip }));
    // the mark leaves one option and lands on the next: at least its outline's worth of pixels
    const needed = 2 * (list.option.width + list.option.height);
    expect(changedPixels(before, after)).toBeGreaterThanOrEqual(needed);
    await page.keyboard.press('Escape');
  });
}
