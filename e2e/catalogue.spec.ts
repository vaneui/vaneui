import AxeBuilder from '@axe-core/playwright';
import type { CDPSession } from '@playwright/test';
import { test, expect, type Locator, type Page } from './base';
import { boxIn, changedPixels, decodePng, edgeInk, inkShare, pixel, shot, type Box } from './pixels';
import { findSpills } from './spills';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CatalogueFixtures'] });

// Every component in every appearance, variant and state of its theme, on every surface and in every mode.

// Known and open. Never lower a threshold for a cell: list it here with the reason and what was measured.

/** The states sweep leaves out their `filled` cells, which have no state of their own; the text checks do not. */
const SURFACELESS = ['text', 'title', 'sectionTitle', 'pageTitle', 'blockquote', 'list', 'listItem', 'label', 'menuLabel'];
/** A selector that matches no element: no filled text is left out of the text checks any more. */
const KNOWN_FILLED_TEXT = ':not(*)';

/** One-line labels run past a 320px phone: to wrap or to cut is undecided. In px, at the most measured. */
const KNOWN_ONE_LINE_LABELS: Record<string, number> = { button: 402, badge: 285, chip: 394, kbd: 351, linkedBadge: 285, linkedChip: 394 };
const KNOWN_PHONE_PAGE_WIDTH = 694;

/** A read-only toggle looks like an editable one on purpose: at 70% opacity its edge fell to 2.2:1. */
const QUIET_ON_SCREEN = new Set(['checkbox--readOnly', 'radio--readOnly', 'radioGroup--readOnly', 'switch--readOnly', 'segmentedControl--readOnly']);

/** The ratio measured per appearance and state (`*`: any). A gap may shrink, never grow. */
type KnownPaintedGap = {
  modes: RegExp;
  items: RegExp;
  part?: string;
  rest?: Record<string, number>;
  hover?: Record<string, number>;
  pressed?: Record<string, number>;
};
/** rules.css stops at two levels, so in a third fill the text keeps its own colors. May shrink, not grow. */
const DEEP_FILL_ITEMS = /--ghost$|^(text|title|sectionTitle|pageTitle|blockquote|list|listItem|label|menuLabel|link|breadcrumb|table|field|navLink|menuItem)--/;
type DeepPin = { floor: number; count: number };
// count: readings under 4.5:1 in the third fill; floor: the lowest of them
const KNOWN_DEEP_FILL: Record<string, { rest: DeepPin }> = {
  primary: { rest: { floor: 1.0, count: 1259 } },
  accent: { rest: { floor: 1.0, count: 1259 } },
  secondary: { rest: { floor: 1.0, count: 1259 } },
  tertiary: { rest: { floor: 1.0, count: 1259 } },
  success: { rest: { floor: 1.0, count: 1259 } },
  danger: { rest: { floor: 1.0, count: 1259 } },
  warning: { rest: { floor: 1.0, count: 453 } },
  info: { rest: { floor: 1.0, count: 1259 } },
};
const KNOWN_DEEP_FILL_GAPS: KnownPaintedGap[] = Object.entries(KNOWN_DEEP_FILL).map(([fill, pin]) => ({
  modes: new RegExp(`^deep-${fill}$`),
  items: DEEP_FILL_ITEMS,
  rest: { '*': pin.rest.floor },
}));

/** No tint is pinned: text keeps 4.5:1 under the pointer and pressed, everywhere. */
const KNOWN_PAINTED_GAPS: KnownPaintedGap[] = [
  ...KNOWN_DEEP_FILL_GAPS,
];

/** The pinned ratio for a reading, if a known gap covers it. */
function knownPaintedGap(mode: string, cell: string, part: string, state: 'rest' | 'hover' | 'pressed') {
  const [recipe, appearance, variant] = cell.slice(`cat-${mode}-`.length).split('--');
  for (const gap of KNOWN_PAINTED_GAPS) {
    if (!gap.modes.test(mode) || !gap.items.test(`${recipe}--${variant}`) || (gap.part && gap.part !== part)) continue;
    const at = gap[state]?.[appearance] ?? gap[state]?.['*'];
    if (at !== undefined) return at;
  }
  return undefined;
}

/** Opens one catalogue mode (see CatalogueFixtures). */
async function open(page: Page, testPage: string, mode: string) {
  await page.goto(`${testPage}&catalogue=${mode}`);
  await page.waitForSelector('[data-cat]');
  // the colors read are the end ones, not a step of a transition
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
}

type ContrastData = { contrastRatio?: number; fgColor?: string; bgColor?: string };

/** The catalogue cell around an axe node, from its target selector. */
const cellOf = async (page: Page, target: string) =>
  page.evaluate((sel) => document.querySelector(sel)?.closest('[data-cat]')?.getAttribute('data-testid') ?? sel, target);

const APPEARANCE_NAMES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'];

/** A caption sits outside its table's painted box, but axe takes the table's fill for its background. */
async function paintCaptionGround(page: Page, scope: string) {
  const painted = await page.evaluate((scope) => {
    type Rgba = [number, number, number, number];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const captions = Array.from(document.querySelectorAll<HTMLElement>(`${scope} caption`));
    for (const caption of captions) {
      const chain: Element[] = [];
      for (let n: Element | null = caption; n; n = n.parentElement) if (n !== caption.parentElement) chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      caption.style.setProperty('background-color', `rgb(${ground.slice(0, 3).map(Math.round).join(', ')})`, 'important');
    }
    return captions.length;
  }, scope);
  return painted;
}

test.describe('text contrast', () => {
  test.describe.configure({ timeout: 180_000 });
  const FILLS = APPEARANCE_NAMES.map(a => `fill-${a}`);
  for (const mode of ['light', 'dark', 'raised', ...FILLS]) {
    test(`every component's text reaches 4.5:1 (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      // every Table entry has a caption: axe reads each on the surface it is drawn on
      expect(await paintCaptionGround(page, `[data-testid="cat-page-${mode}"]`), 'captions').toBeGreaterThanOrEqual(27);
      const results = await new AxeBuilder({ page })
        .include(`[data-testid="cat-page-${mode}"]`)
        // WCAG 1.4.3 leaves out the text of an inactive component
        .exclude('[data-cat-state="disabled"]')
        .exclude(KNOWN_FILLED_TEXT)
        .withRules(['color-contrast'])
        .analyze();
      const failures: string[] = [];
      for (const v of results.violations) {
        for (const n of v.nodes) {
          const data = (n.any[0]?.data ?? {}) as ContrastData;
          failures.push(`${await cellOf(page, String(n.target[0]))}: ${data.contrastRatio}:1 ${data.fgColor} on ${data.bgColor}`);
        }
      }
      expect(failures).toEqual([]);
      const checked = results.passes.reduce((sum, rule) => sum + rule.nodes.length, 0);
      expect(checked).toBeGreaterThan(1000);
    });
  }
});

// axe cannot read a ::before surface, nor a hovered or pressed one, so this reads the painted pixels.

/** What a reader points at and presses: controls, links, an Accordion row, a body row of a Table. */
const POINTABLE = 'a[href], button, input:not([type=hidden]), select, textarea, summary, tbody > tr';

const PAINTED_MODES = ['light', 'dark', 'raised', ...APPEARANCE_NAMES.map(a => `fill-${a}`), ...APPEARANCE_NAMES.map(a => `fill-dark-${a}`)];

/** Its color with the opacity it is drawn at, its boxes, and its component (the first `vane-` class). */
type PaintedText = { cell: string; part: string; text: string; ink: number[]; boxes: Box[] };

/** Four cells to a row: a single column made pages 200,000px tall to screenshot. */
async function compactCells(page: Page, mode: string) {
  await page.addStyleTag({ content: `
    [data-testid="cat-page-${mode}"] div:has(> [data-cat]) { width: 976px; }
    [data-cat-skip] { display: none !important; }
    *, ::before, ::after { animation: none !important; }
  ` });
  const outside = await page.evaluate((mode) => {
    // the innermost one, where the surfaces nest (the refill and deep modes)
    const surface = Array.from(document.querySelectorAll(`[data-testid^="cat-fill-"]:not([data-cat]), [data-testid="cat-page-${mode}"] > .vane-card`)).pop()
      ?? document.querySelector(`[data-testid="cat-page-${mode}"]`)!;
    const s = surface.getBoundingClientRect();
    return Array.from(document.querySelectorAll('[data-cat]')).filter(cell => {
      const r = cell.getBoundingClientRect();
      return r.left < s.left || r.right > s.right || r.top < s.top || r.bottom > s.bottom;
    }).length;
  }, mode);
  expect(outside, 'cells laid out past the surface of the mode').toBe(0);
}

/** But the cells `skip` names and disabled ones (WCAG 1.4.3 leaves those out). */
async function textsIn(page: Page, scope: string, skip: string): Promise<PaintedText[]> {
  return page.evaluate(({ scope, skip }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const opacities = new Map<Element, number>();
    const opacityOf = (el: Element | null): number => {
      if (!el) return 1;
      if (!opacities.has(el)) opacities.set(el, parseFloat(getComputedStyle(el).opacity) * opacityOf(el.parentElement));
      return opacities.get(el)!;
    };
    type Edges = { left: number; top: number; right: number; bottom: number };
    /** The part of a box its clipping parts in the cell leave visible. */
    const visible = (el: Element, cell: Element, r: Edges): Edges => {
      let { left, top, right, bottom } = r;
      for (let n: Element | null = el; n && n !== cell.parentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const b = n.getBoundingClientRect();
        left = Math.max(left, b.left); right = Math.min(right, b.right); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
      }
      return { left, top, right, bottom };
    };
    const out: { cell: string; part: string; text: string; ink: number[]; boxes: { x: number; y: number; width: number; height: number }[] }[] = [];
    const partOf = (el: Element) => Array.from(el.closest('[data-vane-type]')?.classList ?? []).find(c => c.startsWith('vane-')) ?? el.tagName.toLowerCase();
    const range = document.createRange();
    const cells = Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]`))
      .filter(c => c.getAttribute('data-cat-state') !== 'disabled' && !c.matches(skip) && c.getClientRects().length > 0);
    for (const cell of cells) {
      const found: { el: Element; text: string; rects: Edges[] }[] = [];
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent?.trim() || !el) continue;
        // a field's value is read below; hidden and decorative text is not read
        if (el.closest('svg, select, textarea, option, .vane-sr-only, .sr-only, [aria-hidden="true"]')) continue;
        if (getComputedStyle(el).visibility === 'hidden') continue;
        range.selectNodeContents(t);
        const rects = Array.from(range.getClientRects()).filter(r => r.width > 0 && r.height > 0);
        if (rects.length) found.push({ el, text: t.textContent.trim().slice(0, 24), rects });
      }
      // the value of a field, in its content box
      for (const el of Array.from(cell.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input:not([type=hidden], [type=checkbox], [type=radio]), textarea, select'))) {
        const cs = getComputedStyle(el);
        const value = el instanceof HTMLSelectElement ? el.selectedOptions[0]?.textContent ?? '' : el.value;
        if (!value.trim() || cs.visibility === 'hidden' || el.getClientRects().length === 0) continue;
        const b = el.getBoundingClientRect();
        const px = (p: string) => parseFloat(cs.getPropertyValue(p));
        found.push({ el, text: value.trim().slice(0, 24), rects: [{
          left: b.left + px('border-left-width') + px('padding-left'), right: b.right - px('border-right-width') - px('padding-right'),
          top: b.top + px('border-top-width') + px('padding-top'), bottom: b.bottom - px('border-bottom-width') - px('padding-bottom'),
        }] });
      }
      for (const { el, text, rects } of found) {
        const ink = toRgba(getComputedStyle(el).color);
        // text made transparent on purpose (a loading Button keeps its label's width)
        if (ink[3] === 0) continue;
        ink[3] *= opacityOf(el);
        const boxes = rects.map(r => visible(el, cell, r)).map(r => {
          const x = Math.ceil(r.left + scrollX), y = Math.ceil(r.top + scrollY);
          return { x, y, width: Math.floor(r.right + scrollX) - x, height: Math.floor(r.bottom + scrollY) - y };
        }).filter(b => b.width >= 2 && b.height >= 2);
        if (boxes.length) out.push({ cell: cell.getAttribute('data-testid')!, part: partOf(el), text, ink, boxes });
      }
    }
    return out;
  }, { scope, skip });
}

const linear = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminanceOf = ([r, g, b]: number[]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const contrastOf = (a: number[], b: number[]) => {
  const [hi, lo] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

type PaintedRead = PaintedText & { under: number[]; ratio: number };

/** Against the most common pixel of its boxes: the glyphs cover a minority of a line box. */
async function readPainted(page: Page, texts: PaintedText[]): Promise<PaintedRead[]> {
  const read: PaintedRead[] = [];
  const left = new Set(texts.map((_, i) => i));
  const view = page.viewportSize()!.height;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < height && left.size; top += view - 200) {
    const here = [...left].filter(i => texts[i].boxes.every(b => b.y >= top && b.y + b.height <= top + view));
    if (!here.length) continue;
    const scrolled = await page.evaluate((y) => { window.scrollTo(0, y); return window.scrollY; }, top);
    const img = await shotOfPage(page);
    for (const i of here) {
      const t = texts[i];
      if (t.boxes.some(b => b.y < scrolled || b.y + b.height > scrolled + img.height)) continue;
      const counts = new Map<number, number>();
      for (const b of t.boxes) {
        for (let y = b.y - scrolled; y < b.y - scrolled + b.height; y++) {
          for (let x = b.x; x < b.x + b.width; x++) {
            const o = (y * img.width + x) * 4;
            const key = (img.data[o] << 16) | (img.data[o + 1] << 8) | img.data[o + 2];
            counts.set(key, (counts.get(key) ?? 0) + 1);
          }
        }
      }
      let mode = 0, most = -1;
      for (const [key, n] of counts) if (n > most) { mode = key; most = n; }
      const under = [mode >> 16, (mode >> 8) & 255, mode & 255];
      const ink = [0, 1, 2].map(c => t.ink[c] * t.ink[3] + under[c] * (1 - t.ink[3]));
      read.push({ ...t, under, ratio: Math.round(contrastOf(ink, under) * 100) / 100 });
      left.delete(i);
    }
  }
  expect(left.size, 'texts the screenshots did not reach').toBe(0);
  return read;
}

/** On the n-th control of every cell and the parts around it. Returns the forced nodes, for `release`. */
async function pointAt(page: Page, cdp: CDPSession, scope: string, n: number, classes: string[]): Promise<number[]> {
  await page.evaluate(({ scope, n, pointable }) => {
    for (const cell of Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]`))) {
      const control = cell.querySelectorAll(pointable)[n];
      if (!control) { cell.setAttribute('data-cat-skip', ''); continue; }
      for (let el: Element | null = control; el && el !== cell.parentElement; el = el.parentElement) el.setAttribute('data-cat-point', '');
    }
  }, { scope, n, pointable: POINTABLE });
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-cat-point]' });
  await force(cdp, nodeIds, classes);
  return nodeIds;
}

async function force(cdp: CDPSession, nodeIds: number[], classes: string[]) {
  await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: classes })));
}

async function release(page: Page, cdp: CDPSession, nodeIds: number[]) {
  await force(cdp, nodeIds, []);
  await page.evaluate(() => {
    document.querySelectorAll('[data-cat-point]').forEach(el => el.removeAttribute('data-cat-point'));
    document.querySelectorAll('[data-cat-skip]').forEach(el => el.removeAttribute('data-cat-skip'));
  });
}

/** A screenshot of the viewport, decoded. */
async function shotOfPage(page: Page) {
  return decodePng(await page.screenshot({ animations: 'disabled' }));
}

/** Returns each text below 4.5:1 with the state it was read in. */
async function readTints(page: Page, mode: string, { only, states = ['rest', 'hover', 'pressed'] }: { only?: string; states?: string[] } = {}) {
  // no cell is left out: a filled MenuLabel takes the text color an outline one has in the same place
  const skip = [KNOWN_FILLED_TEXT, ...(only ? [`:not(${only})`] : [])].join(', ');
  if (only) await page.evaluate((only) => document.querySelectorAll(`[data-cat]:not(${only})`).forEach(el => el.setAttribute('data-cat-only', '')), only);
  await page.addStyleTag({ content: '[data-cat-only] { display: none !important; }' });
  const low: string[] = [];
  const counted: Record<string, number> = {};
  /** readings under 4.5:1 that a known gap covers, per state, and the lowest of them */
  const known: Record<string, number> = { rest: 0, hover: 0, pressed: 0 };
  /** the texts read at rest, per component part (`vane-table-caption`) */
  const parts: Record<string, number> = {};
  const knownFloor: Record<string, number> = {};
  const atRest = new Map<string, number>();
  const note = (state: 'rest' | 'hover' | 'pressed', reads: PaintedRead[]) => {
    counted[state] = (counted[state] ?? 0) + reads.length;
    for (const r of reads) {
      const key = `${r.cell} "${r.text}"`;
      if (state === 'rest') {
        atRest.set(key, r.ratio);
        parts[r.part] = (parts[r.part] ?? 0) + 1;
      }
      // a text the pointer does not change is reported once, at rest
      else if (atRest.get(key) === r.ratio) continue;
      if (r.ratio >= 4.5) continue;
      const pinned = knownPaintedGap(mode, r.cell, r.part, state);
      if (pinned !== undefined && r.ratio >= pinned) {
        known[state]++;
        knownFloor[state] = Math.min(knownFloor[state] ?? Infinity, r.ratio);
        continue;
      }
      const line = `${r.cell} (${state}) ${r.part}: "${r.text}" ${r.ratio}:1 on rgb(${r.under.join(', ')})${pinned === undefined ? '' : `, known at ${pinned}:1`}`;
      if (!low.includes(line)) low.push(line);
    }
  };
  if (states.includes('rest')) note('rest', await readPainted(page, await textsIn(page, mode, skip)));
  if (states.includes('hover') || states.includes('pressed')) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    for (let n = 0; ; n++) {
      const nodes = await pointAt(page, cdp, mode, n, ['hover']);
      if (!nodes.length) { await release(page, cdp, nodes); break; }
      if (states.includes('hover')) note('hover', await readPainted(page, await textsIn(page, mode, skip)));
      if (states.includes('pressed')) {
        await force(cdp, nodes, ['hover', 'active']);
        note('pressed', await readPainted(page, await textsIn(page, mode, skip)));
      }
      await release(page, cdp, nodes);
    }
    await cdp.detach();
  }
  return { low, counted, known, knownFloor, parts };
}

test.describe('text on what is painted under it', () => {
  test.describe.configure({ timeout: 300_000 });
  test.use({ viewport: { width: 1280, height: 4000 } });

  // the control's ::before draws the selected segment, which axe cannot see
  for (const mode of PAINTED_MODES) {
    test(`every SegmentedControl label reaches 4.5:1 on the surface painted under it (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await compactCells(page, mode);
      const { low, counted } = await readTints(page, mode, { only: '[data-cat="segmentedControl"]', states: ['rest'] });
      // every segment label of every enabled entry: 9 appearances x 4 variants x 4 states x 2 labels
      expect(counted.rest).toBeGreaterThanOrEqual(288);
      expect(low).toEqual([]);
    });
  }

  // A caption sits on the surface around its table, so it takes the text color of that surface.
  for (const mode of [...PAINTED_MODES, ...APPEARANCE_NAMES.map(a => `refill-${a}`)]) {
    test(`every Table caption reaches 4.5:1 on the surface it sits on (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await compactCells(page, mode);
      const captions = await page.evaluate(() => Array.from(document.querySelectorAll('[data-cat="table"]:not([data-cat-state="disabled"]) caption')).length);
      const { low, parts } = await readTints(page, mode, { only: '[data-cat="table"]', states: ['rest'] });
      expect(captions).toBeGreaterThanOrEqual(27);
      expect(parts['vane-table-caption'] ?? 0, 'captions read').toBeGreaterThanOrEqual(captions);
      expect(low.filter(line => line.includes(' vane-table-caption: '))).toEqual([]);
    });
  }

  for (const mode of PAINTED_MODES) {
    test(`every entry's text reaches 4.5:1 on what is painted under it, at rest, under the pointer and pressed (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await compactCells(page, mode);
      const { low, counted } = await readTints(page, mode);
      expect(counted.rest).toBeGreaterThan(4000);
      expect(counted.hover).toBeGreaterThan(2000);
      expect(counted.pressed).toBeGreaterThan(2000);
      expect(low).toEqual([]);
    });
  }

  // Each rule writes the stop level by level, so two and three levels of fills are measured.
  for (const depth of ['refill', 'deep'] as const) {
    for (const fill of APPEARANCE_NAMES) {
      const mode = `${depth}-${fill}`;
      const where = depth === 'refill' ? 'fill > outline Card > fill' : 'fill > outline Card > fill > outline Card > fill';
      test(`every entry's text reaches 4.5:1 on what is painted under it in a ${fill} fill nested as ${where}, at rest, under the pointer and pressed (${mode})`, async ({ page, testPage }) => {
        await open(page, testPage, mode);
        await compactCells(page, mode);
        const { low, counted, known, knownFloor } = await readTints(page, mode);
        // what was measured, for re-pinning KNOWN_DEEP_FILL
        if (depth === 'deep') test.info().annotations.push({ type: 'measured', description: JSON.stringify({ fill, known, floor: knownFloor }) });
        expect(counted.rest).toBeGreaterThan(4000);
        expect(counted.hover).toBeGreaterThan(2000);
        expect(counted.pressed).toBeGreaterThan(2000);
        expect(low).toEqual([]);
        // the third level is a known gap at rest: it may cover fewer texts, never more
        const pin = KNOWN_DEEP_FILL[fill];
        if (depth === 'deep' && pin) {
          expect({ rest: known.rest, hover: known.hover, pressed: known.pressed }, 'texts under 4.5:1 that a known gap covers, more than measured')
            .toEqual({ rest: Math.min(known.rest, pin.rest.count), hover: 0, pressed: 0 });
        }
      });
    }
  }

  // These paint a surface of their own, so the gap above must not hide them. A ghost item paints none.
  const SELECTED_AT_REST = [
    '[data-cat="segmentedControl"]',
    '[data-cat="navLink"][data-cat-state="active"]:not([data-cat-variant="ghost"])',
    '[data-cat="menuItem"][data-cat-state="current"]:not([data-cat-variant="ghost"])',
  ].join(', ');
  for (const fill of APPEARANCE_NAMES) {
    const mode = `deep-${fill}`;
    test(`a selected segment, an active NavLink and a current MenuItem keep their text at 4.5:1 on the surface they paint at rest in a ${fill} fill nested as fill > outline Card > fill > outline Card > fill (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await compactCells(page, mode);
      await page.evaluate((only) => document.querySelectorAll(`[data-cat]:not(${only})`).forEach(el => el.setAttribute('data-cat-only', '')), SELECTED_AT_REST);
      await page.addStyleTag({ content: '[data-cat-only] { display: none !important; }' });
      // WCAG 1.4.3 leaves out the text of an inactive component
      const cells = await page.evaluate((only) => Array.from(document.querySelectorAll(only))
        .filter(cell => cell.getAttribute('data-cat-state') !== 'disabled')
        .map(cell => cell.getAttribute('data-testid')!), SELECTED_AT_REST);
      // the label of the checked segment of each SegmentedControl (the other one sits on the track)
      const selected: Record<string, string> = await page.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('[data-cat="segmentedControl"]'))
        .map(cell => [cell.getAttribute('data-testid')!, cell.querySelector('label:has(input:checked)')?.textContent?.trim() ?? ''])));
      const texts = (await textsIn(page, mode, KNOWN_FILLED_TEXT)).filter(t => !(t.cell in selected) || t.text === selected[t.cell]);
      const reads = await readPainted(page, texts);
      // 9 appearances: a SegmentedControl in 4 variants and 4 states, a NavLink and a MenuItem in 3 variants
      expect(cells.length).toBeGreaterThanOrEqual(198);
      expect(reads.map(r => r.cell).sort()).toEqual([...cells].sort());
      const low = reads.filter(r => r.ratio < 4.5)
        .map(r => `${r.cell} ${r.part}: "${r.text}" ${r.ratio}:1, text rgb(${r.ink.slice(0, 3).join(', ')}) on rgb(${r.under.join(', ')})`);
      expect(low, 'a selected or current label under 4.5:1 on the surface it paints').toEqual([]);
    });
  }
});

// A press is a step past the hover, the same way. A Table row and a disabled control take no press.

/** In luminance contrast, just under the smallest step the library drew (#f5f5f5 to #ededed, 1.07:1). */
const MIN_PRESS_STEP = 1.06;

/** 3px in, past a border and the curve of a corner. Read with no ink, so `under` is the paint there. */
async function controlBoxes(page: Page, scope: string, n: number): Promise<PaintedText[]> {
  return page.evaluate(({ scope, n, pointable }) => {
    const out: { cell: string; part: string; text: string; ink: number[]; boxes: { x: number; y: number; width: number; height: number }[] }[] = [];
    for (const cell of Array.from(document.querySelectorAll(`[data-cat][data-testid^="cat-${scope}-"]`))) {
      if (cell.matches('[data-cat-skip]') || cell.getAttribute('data-cat-state') === 'disabled') continue;
      const control = cell.querySelectorAll(pointable)[n];
      if (!control || control.matches('tbody > tr, :disabled, [aria-disabled="true"]') || getComputedStyle(control).pointerEvents === 'none') continue;
      const r = control.getBoundingClientRect();
      let [left, top, right, bottom] = [r.left + 3, r.top + 3, r.right - 3, r.bottom - 3];
      for (let el = control.parentElement; el && el !== cell.parentElement; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const b = el.getBoundingClientRect();
        left = Math.max(left, b.left); right = Math.min(right, b.right); top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom);
      }
      const x = Math.ceil(left + scrollX), y = Math.ceil(top + scrollY);
      const box = { x, y, width: Math.floor(right + scrollX) - x, height: Math.floor(bottom + scrollY) - y };
      if (box.width < 2 || box.height < 2) continue;
      const part = Array.from(control.classList).find(c => c.startsWith('vane-')) ?? control.tagName.toLowerCase();
      out.push({ cell: cell.getAttribute('data-testid')!, part, text: (control.textContent ?? '').trim().slice(0, 24), ink: [0, 0, 0, 0], boxes: [box] });
    }
    return out;
  }, { scope, n, pointable: POINTABLE });
}

/** The controls whose press is no step beyond their hover, and how many paint a hover step at all. */
async function readPressSteps(page: Page, mode: string) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const low: string[] = [];
  let stepped = 0;
  const rgb = (c: number[]) => `rgb(${c.join(', ')})`;
  for (let n = 0; ; n++) {
    const nodes = await pointAt(page, cdp, mode, n, []);
    if (!nodes.length) { await release(page, cdp, nodes); break; }
    const boxes = await controlBoxes(page, mode, n);
    const paint = new Map<string, number[][]>();
    const read = async () => {
      for (const r of await readPainted(page, boxes)) paint.set(r.cell, [...(paint.get(r.cell) ?? []), r.under]);
    };
    await read();
    await force(cdp, nodes, ['hover']);
    await read();
    await force(cdp, nodes, ['hover', 'active']);
    await read();
    await release(page, cdp, nodes);
    for (const { cell, part, text } of boxes) {
      const [rest, hover, pressed] = paint.get(cell)!;
      if (rgb(rest) === rgb(hover)) continue;
      stepped++;
      const towards = Math.sign(luminanceOf(hover) - luminanceOf(rest));
      const step = Math.round(contrastOf(hover, pressed) * 100) / 100;
      const sameWay = Math.sign(luminanceOf(pressed) - luminanceOf(hover)) === towards;
      if (sameWay && step >= MIN_PRESS_STEP) continue;
      const what = rgb(pressed) === rgb(hover) ? 'the hover paint' : rgb(pressed) === rgb(rest) ? 'the rest paint' : sameWay ? `${step}:1 past the hover` : 'a step back towards rest';
      low.push(`${cell} ${part} "${text}": rest ${rgb(rest)}, hover ${rgb(hover)}, pressed ${rgb(pressed)} (${what})`);
    }
  }
  await cdp.detach();
  return { low, stepped };
}

test.describe('a pressed step beyond the hover', () => {
  test.describe.configure({ timeout: 300_000 });
  test.use({ viewport: { width: 1280, height: 4000 } });

  for (const mode of PAINTED_MODES) {
    test(`every control that paints a hover step paints a further one when pressed (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await compactCells(page, mode);
      const { low, stepped } = await readPressSteps(page, mode);
      expect(stepped, 'controls that paint a hover step').toBeGreaterThan(300);
      expect(low).toEqual([]);
    });
  }
});

// A read-only field takes no input, so a step would mislead. The sweep above skips an unchanged hover.

type FieldLook = { cell: string; field: string; paint: number[]; color: string; border: string; shadow: string };

/** Runs in the page: what each read-only text field of a scope shows. */
function readOnlyLooks(scope: string): FieldLook[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const toRgba = (color: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const paintAt = (el: Element) => {
    const layers: number[][] = [];
    for (let at: Element | null = el; at; at = at.parentElement) {
      const bg = toRgba(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]).slice(0, 3).map(Math.round);
  };
  const out: FieldLook[] = [];
  for (const cell of Array.from(document.querySelectorAll(`[data-cat][data-testid^="cat-${scope}-"]`))) {
    for (const field of Array.from(cell.querySelectorAll('input:not([type=hidden], [type=checkbox], [type=radio]), select, textarea'))) {
      if (!field.matches('[readonly], [data-readonly="true"]') || field.matches(':disabled')) continue;
      const s = getComputedStyle(field);
      out.push({
        cell: cell.getAttribute('data-testid')!,
        field: `${field.tagName.toLowerCase()} ${field.getAttribute('data-variant') ?? ''}`,
        paint: paintAt(field),
        color: s.color,
        border: s.borderTopColor,
        shadow: s.boxShadow,
      });
    }
  }
  return out;
}

test.describe('a read-only field under the pointer and pressed', () => {
  test.describe.configure({ timeout: 180_000 });

  for (const mode of PAINTED_MODES) {
    test(`every read-only field paints the same at rest, under the pointer and pressed (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      await page.addStyleTag({ content: '*, ::before, ::after { animation: none !important; }' });
      await page.evaluate((mode) => {
        for (const cell of Array.from(document.querySelectorAll(`[data-cat][data-testid^="cat-${mode}-"]`))) {
          for (const field of Array.from(cell.querySelectorAll('input:not([type=hidden], [type=checkbox], [type=radio]), select, textarea'))) {
            if (!field.matches('[readonly], [data-readonly="true"]')) continue;
            for (let el: Element | null = field; el && el !== cell.parentElement; el = el.parentElement) el.setAttribute('data-cat-point', '');
          }
        }
      }, mode);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-cat-point]' });
      const rest = await page.evaluate(readOnlyLooks, mode);
      await force(cdp, nodeIds, ['hover']);
      const hover = await page.evaluate(readOnlyLooks, mode);
      await force(cdp, nodeIds, ['hover', 'active']);
      const pressed = await page.evaluate(readOnlyLooks, mode);
      await release(page, cdp, nodeIds);
      await cdp.detach();

      // every read-only field of the field recipes, in every appearance and variant
      expect(rest.length).toBeGreaterThan(100);
      const show = (l: FieldLook) => `paint rgb(${l.paint.join(', ')}), text ${l.color}, line ${l.border} / ${l.shadow}`;
      const changed: string[] = [];
      rest.forEach((at, i) => {
        for (const [state, look] of [['hover', hover[i]], ['pressed', pressed[i]]] as const) {
          if (show(look) !== show(at)) changed.push(`${at.cell} ${at.field} (${state}): ${show(look)}; at rest ${show(at)}`);
        }
      });
      expect(changed).toEqual([]);
    });
  }
});

// A surface that paints its own background inside a fill starts over: what sits in it looks as on the page.

/** Per cell (keyed without its scope), the colors of everything it draws. */
async function looksOf(page: Page, scope: string): Promise<Map<string, string>> {
  const entries = await page.evaluate((scope) => Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]`), cell => {
    const parts = Array.from(cell.querySelectorAll('*'), el => {
      const cs = getComputedStyle(el);
      const vane = Array.from(el.classList).find(n => n.startsWith('vane-')) ?? el.tagName.toLowerCase();
      return `${vane}: color ${cs.color}, background ${cs.backgroundColor}, border ${cs.borderTopColor} ${cs.borderInlineStartColor}, fill ${cs.fill}`;
    });
    return [cell.getAttribute('data-testid')!.slice(`cat-${scope}-`.length), parts.join('\n')] as const;
  }), scope);
  return new Map(entries);
}

test.describe('an outline surface on a fill', () => {
  test.describe.configure({ timeout: 180_000 });
  for (const fill of APPEARANCE_NAMES) {
    test(`every entry in an outline Card on the ${fill} fill looks as in a Card on the page`, async ({ page, testPage }) => {
      // a skeleton pulses: compare the colors at rest
      const still = '*, ::before, ::after { animation: none !important; }';
      await open(page, testPage, 'card');
      await page.addStyleTag({ content: still });
      const reference = await looksOf(page, 'card');
      await open(page, testPage, `nested-${fill}`);
      await page.addStyleTag({ content: still });
      const nested = await looksOf(page, `nested-${fill}`);
      expect(reference.size).toBeGreaterThan(1000);
      expect(nested.size).toBe(reference.size);
      const differ: string[] = [];
      for (const [key, look] of reference) {
        const other = nested.get(key) ?? '';
        if (other === look) continue;
        const [a, b] = [look.split('\n'), other.split('\n')];
        const i = a.findIndex((line, n) => line !== b[n]);
        differ.push(`${key}: ${b[i]} (in a Card on the page: ${a[i]})`);
      }
      expect(differ).toEqual([]);
    });
  }
});

// A state must change the look. CI's fonts draw 400 and 600 alike, so a change of weight alone is let off there.

/** The two weights and the family asked for; `weightOnlyState` adds the fonts the page drew it in. */
type WeightOnly = { text: string; from: string; to: string; family: string };

/** Null unless weight is all that changed, across the line of 500 to 600, and the font draws both alike. */
async function weightOnlyState(page: Page, cellId: string, baseId: string): Promise<{ texts: WeightOnly[]; drawn: string[] } | null> {
  const texts = await page.evaluate(async ({ cellId, baseId }) => {
    const cell = document.querySelector(`[data-testid="${cellId}"]`);
    const base = document.querySelector(`[data-testid="${baseId}"]`);
    if (!cell || !base) return null;
    const ours = [cell, ...Array.from(cell.querySelectorAll('*'))];
    const theirs = [base, ...Array.from(base.querySelectorAll('*'))];
    if (ours.length !== theirs.length || ours.some((el, i) => el.tagName !== theirs[i].tagName)) return null;
    const differ = new Set<string>();
    const reweighted: { el: Element; text: string; style: CSSStyleDeclaration; from: string; to: string }[] = [];
    ours.forEach((el, i) => {
      for (const pseudo of [null, '::before', '::after', '::marker', '::placeholder']) {
        const a = getComputedStyle(el, pseudo), b = getComputedStyle(theirs[i], pseudo);
        for (const name of new Set([...Array.from(a), ...Array.from(b)])) {
          if (!name.startsWith('--') && a.getPropertyValue(name) !== b.getPropertyValue(name)) differ.add(name);
        }
        if (a.fontWeight === b.fontWeight) continue;
        // the text this box draws: its own text nodes, a field's value, a pseudo-element's content, a placeholder
        const text = pseudo === null
          ? (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value
            : Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent ?? '').join(''))
          : pseudo === '::placeholder' ? el.getAttribute('placeholder') ?? ''
          : /^"(.*)"$/.exec(a.content)?.[1] ?? '';
        const shown = el.getClientRects().length > 0 && a.visibility === 'visible' && !el.closest('.vane-sr-only, .sr-only');
        if (text.trim() && shown) reweighted.push({ el, text: text.trim(), style: a, from: b.fontWeight, to: a.fontWeight });
      }
    });
    if (differ.size !== 1 || !differ.has('font-weight') || !reweighted.length) return null;
    // across the line between 500 and 600, which a font with faces on both sides draws with two faces
    const regularToBold = ({ from, to }: { from: string; to: string }) => {
      const [lighter, heavier] = [parseFloat(from), parseFloat(to)].sort((x, y) => x - y);
      return lighter <= 500 && heavier >= 600;
    };
    if (!reweighted.every(regularToBold)) return null;
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const out: { text: string; from: string; to: string; family: string }[] = [];
    for (const { text, style, from, to } of reweighted) {
      const size = parseFloat(style.fontSize);
      const fonts = [from, to].map(w => `${style.fontStyle} ${w} ${style.fontSize} ${style.fontFamily}`);
      await Promise.all(fonts.map(f => document.fonts.load(f, text)));
      // a font string the canvas refuses leaves the one before it: nothing measured, nothing let off
      const widths = fonts.map(f => { ctx.font = '1px x-unset'; ctx.font = f; return ctx.font === '1px x-unset' ? NaN : ctx.measureText(text).width; });
      if (widths.some(Number.isNaN) || widths[0] !== widths[1]) return null;
      canvas.width = Math.ceil(widths[0] + 2 * size);
      canvas.height = Math.ceil(3 * size);
      const [lighter, heavier] = fonts.map(f => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = f;
        ctx.fillStyle = '#000';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, size, canvas.height / 2);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      });
      // no ink (no glyph for the text) proves nothing about the font
      if (!lighter.some((v, i) => i % 4 === 3 && v > 0)) return null;
      if (lighter.some((v, i) => v !== heavier[i])) return null;
      out.push({ text: text.slice(0, 24), from, to, family: style.fontFamily });
    }
    // marked for the lookup of the fonts drawn below, which removes the mark
    reweighted.forEach(({ el }) => el.setAttribute('data-cat-weight-text', ''));
    return out;
  }, { cellId, baseId });
  if (!texts) return null;
  // the fonts the browser drew the texts in, for the record (the family list names what is asked for)
  const cdp = await page.context().newCDPSession(page);
  const drawn = new Set<string>();
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-cat-weight-text]' });
    for (const nodeId of nodeIds) {
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      fonts.forEach(f => drawn.add(f.familyName));
    }
  } finally {
    await cdp.detach();
    await page.evaluate(() => document.querySelectorAll('[data-cat-weight-text]').forEach(el => el.removeAttribute('data-cat-weight-text')));
  }
  return { texts, drawn: [...drawn] };
}

test('every state changes how the component looks', async ({ page, testPage }) => {
  test.setTimeout(180_000);
  await open(page, testPage, 'forced');
  const same: string[] = [];
  const cells = (await cellsOf(page, 'fc-light')).filter(c => c.state && !QUIET_ON_SCREEN.has(`${c.recipe}--${c.state}`)
    && !(SURFACELESS.includes(c.recipe) && c.variant === 'filled'));
  for (const cell of cells) {
    // two renders match to the bit; at least 50 pixels, so an antialiased edge or a caret is not a state
    const changed = changedPixels(await shot(page.getByTestId(cell.id)), await shot(page.getByTestId(baseOf(cell))), 6);
    if (changed >= 50) continue;
    // a weight change the page's font cannot draw (see above): checked by its computed weight
    const weight = await weightOnlyState(page, cell.id, baseOf(cell));
    if (weight) {
      const weights = [...new Set(weight.texts.map(t => `font-weight ${t.from} to ${t.to}`))].join(', ');
      const families = [...new Set(weight.texts.map(t => t.family))].join(' | ');
      const note = `${cell.id}: ${weights} is the only change from its base (${changed}px), and the page's font draws the two weights the same `
        + `(font-family: ${families}; drawn in ${weight.drawn.join(', ') || 'an unknown font'}). Checked by its computed weight.`;
      test.info().annotations.push({ type: 'state shown by weight alone', description: note });
      // the CI reporter prints no annotations; a line that starts with ::notice is one on the Actions run
      console.log(`\n::notice title=Catalogue state shown by weight alone::${note}`);
      continue;
    }
    same.push(`${cell.id} (${changed}px)`);
  }
  expect(same).toEqual([]);
});

// A contrast theme drops shadows and gradients, so what showed a state with them must be drawn again.

/** A read-only field looks like an editable one in forced colors, as a native one does. */
const QUIET_STATES = new Set(['readOnly']);

type Cell = { id: string; recipe: string; variant: string; state: string };

async function cellsOf(page: Page, scope: string): Promise<Cell[]> {
  return page.evaluate((scope) => Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]`), el => ({
    id: el.getAttribute('data-testid')!,
    recipe: el.getAttribute('data-cat')!,
    variant: el.getAttribute('data-cat-variant')!,
    state: el.getAttribute('data-cat-state')!,
  })), scope);
}

/** The base cell of a state cell: same recipe and variant, no state. */
const baseOf = (cell: Cell) => cell.id.replace(/--[^-]+$/, '--_');

const CONTROLS = 'button, input:not([type=hidden]), select, textarea, [role=button], [role=switch]';

/** The part of a cell a state is read on: its first control or link, else what the cell draws. */
async function controlOf(cell: Locator): Promise<Locator> {
  const control = cell.locator(`:is(${CONTROLS}, a[href], summary):visible`).first();
  return (await control.count()) ? control : cell.locator(':scope > *').first();
}

/** Elements a reader needs to find: buttons and fields always, and the controls that show a box. */
async function edgeTargets(page: Page, scope: string): Promise<{ cell: string; index: number }[]> {
  return page.evaluate(({ scope, controls }) => {
    const out: { cell: string; index: number }[] = [];
    // an inactive control is exempt (WCAG 1.4.11), and draws in GrayText at the disabled opacity
    for (const cell of Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]:not([data-cat-state="disabled"])`))) {
      Array.from(cell.querySelectorAll(controls)).forEach((el, index) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8 || parseFloat(s.opacity) < 0.1 || s.visibility === 'hidden' || el.closest('.vane-sr-only')) return;
        out.push({ cell: cell.getAttribute('data-testid')!, index });
      });
    }
    return out;
  }, { scope, controls: CONTROLS });
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/** Presses Tab from the stop before it. False when the cell has nothing focusable. */
async function tabInto(page: Page, cellId: string): Promise<boolean> {
  const ready = await page.evaluate(({ cellId, focusable }) => {
    (document.activeElement as HTMLElement | null)?.blur();
    const cell = document.querySelector(`[data-testid="${cellId}"]`)!;
    const target = Array.from(cell.querySelectorAll<HTMLElement>(focusable)).find(el => el.tabIndex >= 0 && el.getClientRects().length > 0);
    if (!target) return false;
    // a focusable stop just before it: a throwaway button in front of the cell
    const before = document.createElement('button');
    before.textContent = 'before';
    before.setAttribute('data-cat-probe', '');
    before.style.cssText = 'position: absolute; width: 1px; height: 1px; opacity: 0;';
    cell.parentElement!.insertBefore(before, cell);
    before.focus();
    target.setAttribute('data-cat-focus', '');
    return true;
  }, { cellId, focusable: FOCUSABLE });
  if (!ready) return false;
  await page.keyboard.press('Tab');
  return true;
}

async function clearFocus(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll('[data-cat-probe]').forEach(el => el.remove());
    document.querySelectorAll('[data-cat-focus]').forEach(el => el.removeAttribute('data-cat-focus'));
    (document.activeElement as HTMLElement | null)?.blur();
  });
}

for (const palette of ['light', 'dark'] as const) {
  test.describe(`forced colors with the ${palette} system palette`, () => {
    test.describe.configure({ timeout: 300_000 });
    test.use({ viewport: { width: 1280, height: 900 } });
    test.beforeEach(async ({ page, testPage }) => {
      await page.emulateMedia({ forcedColors: 'active', colorScheme: palette });
      await open(page, testPage, 'forced');
    });

    // one test per page: both in one ran close to the time budget on a busy 4-core machine
    for (const scope of ['fc-light', 'fc-dark']) test(`every state looks different from the base (${scope === 'fc-light' ? 'light' : 'dark'} page)`, async ({ page }) => {
      const same: string[] = [];
      let compared = 0;
      {
        const cells = (await cellsOf(page, scope)).filter(c => c.state && !QUIET_STATES.has(c.state));
        // states that show on screen (the screen sweep below reports the ones that do not)
        await page.emulateMedia({ forcedColors: 'none' });
        const shown = new Set<string>();
        for (const cell of cells) {
          if (changedPixels(await shot(page.getByTestId(cell.id)), await shot(page.getByTestId(baseOf(cell)))) > 0) shown.add(cell.id);
        }
        await page.emulateMedia({ forcedColors: 'active' });
        for (const cell of cells.filter(c => shown.has(c.id))) {
          const on = page.getByTestId(cell.id);
          const off = page.getByTestId(baseOf(cell));
          const [onImg, offImg] = [await shot(on), await shot(off)];
          const changed = changedPixels(onImg, offImg);
          // at least 8% of the control or most of its ink: more than a change of text weight
          const box = await boxIn(off, await controlOf(off));
          const ink = inkShare(offImg, box, pixel(offImg, 0, 0)) * box.width * box.height;
          const needed = Math.max(24, Math.min(0.08 * box.width * box.height, 0.6 * ink));
          compared++;
          if (changed < needed) same.push(`${cell.id}: ${changed} of ${Math.round(needed)} pixels`);
        }
      }
      expect(compared).toBeGreaterThan(50);
      expect(same).toEqual([]);
    });

    test('every button and field shows its edge', async ({ page }) => {
      const missing: string[] = [];
      let checked = 0;
      for (const scope of ['fc-light', 'fc-dark']) {
        for (const { cell, index } of await edgeTargets(page, scope)) {
          const c = page.getByTestId(cell);
          const img = await shot(c);
          const edges = edgeInk(img, await boxIn(c, c.locator(CONTROLS).nth(index)), pixel(img, 0, 0));
          const faint = Object.entries(edges).filter(([, share]) => share < 0.9);
          checked++;
          if (faint.length) missing.push(`${cell} #${index}: ${faint.map(([s, v]) => `${s} ${v.toFixed(2)}`).join(', ')}`);
        }
      }
      expect(checked).toBeGreaterThan(100);
      expect(missing).toEqual([]);
    });

    test('keyboard focus shows on everything that takes it', async ({ page }) => {
      const hidden: string[] = [];
      let checked = 0;
      for (const scope of ['fc-light', 'fc-dark']) {
        for (const cell of (await cellsOf(page, scope)).filter(c => !c.state)) {
          const c = page.getByTestId(cell.id);
          const before = await shot(c);
          if (!(await tabInto(page, cell.id))) { await clearFocus(page); continue; }
          const el = c.locator('[data-cat-focus]');
          const focused = await el.evaluate(node => node.matches(':focus-visible'));
          const after = await shot(c);
          const box = await boxIn(c, el);
          await clearFocus(page);
          checked++;
          if (!focused) { hidden.push(`${cell.id}: Tab did not reach it`); continue; }
          const needed = 2 * (box.width + box.height);
          const changed = changedPixels(before, after);
          if (changed < needed) hidden.push(`${cell.id}: ${changed} of ${needed} pixels`);
        }
      }
      expect(checked).toBeGreaterThan(50);
      expect(hidden).toEqual([]);
    });
  });
}

test('keyboard focus shows on everything that takes it (normal colors)', async ({ page, testPage }) => {
  test.setTimeout(300_000);
  await open(page, testPage, 'forced');
  const hidden: string[] = [];
  for (const scope of ['fc-light', 'fc-dark']) {
    for (const cell of (await cellsOf(page, scope)).filter(c => !c.state)) {
      const c = page.getByTestId(cell.id);
      const before = await shot(c);
      if (!(await tabInto(page, cell.id))) { await clearFocus(page); continue; }
      const el = c.locator('[data-cat-focus]');
      const after = await shot(c);
      const box = await boxIn(c, el);
      await clearFocus(page);
      const needed = 2 * (box.width + box.height);
      const changed = changedPixels(before, after);
      if (changed < needed) hidden.push(`${cell.id}: ${changed} of ${needed} pixels`);
    }
  }
  expect(hidden).toEqual([]);
});

// Paper is white, the scheme light, and a background prints only with `print-color-adjust: exact`.

type PrintRead = { text: string[]; lost: string[]; texts: number; states: number };

async function readPrint(page: Page, scope: string): Promise<PrintRead> {
  return page.evaluate(({ scope, knownFilledText }) => {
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
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const luminance = ([r, g, b]: Rgba) => {
      const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    const paper: Rgba = [255, 255, 255, 1];
    const printedBg = (el: Element, pseudo?: string): Rgba | null => {
      const cs = getComputedStyle(el, pseudo);
      const bg = toRgba(cs.backgroundColor);
      return bg[3] > 0 && cs.printColorAdjust === 'exact' ? bg : null;
    };
    const opacityOf = (el: Element | null) => {
      let o = 1;
      for (let n = el; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity);
      return o;
    };
    const under = (el: Element | null): Rgba => {
      const layers: Rgba[] = [];
      // a caption sits on the surface around its table, so the table's own background is not under it
      const outside = el?.closest('caption')?.parentElement;
      for (let node = el; node; node = node.parentElement) {
        if (node === outside) continue;
        // a SegmentedControl draws its selected surface as its own ::before, under the checked segment
        if (node.classList.contains('vane-segmented-control') && el?.closest('.vane-segmented-control-item:has(> :checked)')) {
          const surface = printedBg(node, '::before');
          if (surface) { layers.push(surface); if (surface[3] >= 1) break; }
        }
        const bg = printedBg(node);
        if (bg) { layers.push(bg); if (bg[3] >= 1) break; }
      }
      return layers.reduceRight<Rgba>((base, layer) => over(layer, base), paper);
    };
    /** Per element its text color, background, edge and opacity, on the screen or as it prints. */
    const look = (cell: Element, print: boolean) => Array.from(cell.querySelectorAll('*'), el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return '';
      const bg = print ? (printedBg(el) ?? 'none') : cs.backgroundColor;
      const edge = ['Top', 'Right', 'Bottom', 'Left'].map(side => {
        const width = cs.getPropertyValue(`border-${side.toLowerCase()}-width`);
        return width === '0px' ? '' : `${width} ${cs.getPropertyValue(`border-${side.toLowerCase()}-color`)}`;
      }).join('|');
      // Chromium prints a box-shadow anyway; other engines drop it with the backgrounds
      const shadow = print && cs.printColorAdjust !== 'exact' ? '' : cs.boxShadow;
      return [el.tagName, cs.color, String(bg), edge, cs.opacity, shadow, cs.outlineStyle === 'none' ? '' : cs.outlineColor,
        el.getBoundingClientRect().width.toFixed(0), el.textContent?.length ?? 0].join(' ');
    }).join('\n');

    const cells = Array.from(document.querySelectorAll(`[data-testid^="cat-${scope}-"]`));
    const byId = new Map(cells.map(c => [c.getAttribute('data-testid')!, c]));
    const text: string[] = [];
    let texts = 0;
    for (const cell of cells) {
      if (cell.getAttribute('data-cat-state') === 'disabled') continue;
      if (cell.matches(knownFilledText)) continue;
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      const seen = new Set<Element>();
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent?.trim() || !el || seen.has(el)) continue;
        seen.add(el);
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || el.closest('.vane-sr-only, [aria-hidden="true"]') || el.getClientRects().length === 0) continue;
        const background = under(el);
        const ink = toRgba(cs.color);
        // text made transparent on purpose (a loading Button keeps its label's width)
        if (ink[3] === 0) continue;
        const ratio = contrast(over([ink[0], ink[1], ink[2], ink[3] * opacityOf(el)], background), background);
        texts++;
        if (ratio < 4.5) text.push(`${cell.getAttribute('data-testid')}: "${t.textContent.trim().slice(0, 20)}" ${ratio}:1`);
      }
    }
    const lost: string[] = [];
    let states = 0;
    for (const cell of cells) {
      if (!cell.getAttribute('data-cat-state')) continue;
      const base = byId.get(cell.getAttribute('data-testid')!.replace(/--[^-]+$/, '--_'));
      if (!base) continue;
      states++;
      if (look(cell, false) !== look(base, false) && look(cell, true) === look(base, true)) lost.push(cell.getAttribute('data-testid')!);
    }
    return { text, lost, texts, states };
  }, { scope, knownFilledText: KNOWN_FILLED_TEXT });
}

test.describe('print', () => {
  test.describe.configure({ timeout: 180_000 });
  for (const scheme of ['light', 'dark'] as const) {
    test(`every entry prints readable text and keeps its state on paper (${scheme} region)`, async ({ page, testPage }) => {
      await page.emulateMedia({ media: 'print' });
      await open(page, testPage, 'print');
      const read = await readPrint(page, `print-${scheme}`);
      expect(read.texts).toBeGreaterThan(1000);
      expect(read.states).toBeGreaterThan(200);
      expect.soft(read.text, 'text below 4.5:1 on paper').toEqual([]);
      expect.soft(read.lost, 'states that show on screen and not on paper').toEqual([]);
    });
  }
});

// Every box and line of text mirrors. A drawing inside an svg does not (a check mark); the svg's box does.

test('every entry mirrors under dir="rtl"', async ({ page, testPage }) => {
  test.setTimeout(180_000);
  await open(page, testPage, 'rtl');
  const off = await page.evaluate(() => {
    // Without inline boxes and words: bidi orders a run of Latin words left to right, as it should.
    const boxes = (cell: Element) => {
      const c = cell.getBoundingClientRect();
      const out: { what: string; left: number; right: number }[] = [];
      const range = document.createRange();
      for (const el of Array.from(cell.querySelectorAll('*'))) {
        if (el.closest('svg') !== el && el.closest('svg')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'inline' || cs.display === 'contents') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        const vane = Array.from(el.classList).find(n => n.startsWith('vane-')) ?? '';
        const what = `${el.tagName.toLowerCase()}${vane ? `.${vane}` : ''}`;
        out.push({ what, left: r.left - c.left, right: c.right - r.right });
        // the extent of its own text, when it holds some directly or in inline children
        const inline = Array.from(el.childNodes).some(n => (n.nodeType === 3 && n.textContent?.trim())
          || (n instanceof Element && getComputedStyle(n).display === 'inline' && n.textContent?.trim()));
        if (!inline) continue;
        range.selectNodeContents(el);
        const rects = Array.from(range.getClientRects()).filter(x => x.width > 0);
        if (!rects.length) continue;
        out.push({ what: `${what} text`, left: Math.min(...rects.map(x => x.left)) - c.left, right: c.right - Math.max(...rects.map(x => x.right)) });
      }
      return out;
    };
    const found: string[] = [];
    let compared = 0;
    for (const ltr of Array.from(document.querySelectorAll('[data-testid^="cat-ltr-"]'))) {
      const id = ltr.getAttribute('data-testid')!.replace('cat-ltr-', 'cat-rtl-');
      const rtl = document.querySelector(`[data-testid="${id}"]`);
      if (!rtl) continue;
      const [a, b] = [boxes(ltr), boxes(rtl)];
      compared++;
      if (a.length !== b.length) { found.push(`${id}: ${a.length} boxes in LTR, ${b.length} in RTL`); continue; }
      const worst = a.map((box, i) => ({ what: box.what, by: Math.max(Math.abs(box.left - b[i].right), Math.abs(box.right - b[i].left)) }))
        .sort((x, y) => y.by - x.by)[0];
      if (worst && worst.by > 1.5) found.push(`${id}: ${worst.what} off by ${worst.by.toFixed(1)}px`);
    }
    return { found, compared };
  });
  expect(off.compared).toBeGreaterThan(300);
  expect(off.found).toEqual([]);
});

// Nothing runs out of its box, and the page does not scroll sideways.

test('every entry fits a 320px phone with long content', async ({ page, testPage }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, testPage, 'phone');
  const found: string[] = [];
  const cells = await cellsOf(page, 'phone');
  expect(cells.length).toBeGreaterThan(80);
  const known: Record<string, number> = {};
  for (const cell of cells) {
    for (const s of await page.evaluate(findSpills, { selector: `[data-testid="${cell.id}"]`, scope: 'all' as const })) {
      if (cell.recipe in KNOWN_ONE_LINE_LABELS) known[cell.recipe] = Math.max(known[cell.recipe] ?? 0, Math.ceil(s.by));
      else found.push(`${cell.id}: ${s.content} out of ${s.owner} by ${s.by}px`);
    }
  }
  expect(found).toEqual([]);
  // the known gaps may shrink, never grow
  const grew = Object.entries(known).filter(([recipe, by]) => by > KNOWN_ONE_LINE_LABELS[recipe] + 2).map(([recipe, by]) => `${recipe}: ${by}px`);
  expect(grew, 'runs out by more than it was measured to').toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the page scrolls sideways more than measured').toBeLessThanOrEqual(KNOWN_PHONE_PAGE_WIDTH + 2);
  // and without them the page does not scroll sideways at all
  await page.evaluate((recipes) => document.querySelectorAll<HTMLElement>('[data-cat]').forEach(el => {
    if (recipes.includes(el.getAttribute('data-cat')!)) el.style.display = 'none';
  }), Object.keys(KNOWN_ONE_LINE_LABELS));
  expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the page scrolls sideways').toBeLessThanOrEqual(320);
});
