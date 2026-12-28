import AxeBuilder from '@axe-core/playwright';
import type { CDPSession } from '@playwright/test';
import { test, expect, type Locator, type Page } from './base';
import { boxIn, changedPixels, decodePng, edgeInk, inkShare, pixel, shot, type Box } from './pixels';
import { findSpills } from './spills';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CatalogueFixtures'] });

// The catalogue sweep. Every component of the library, in every appearance, variant and state its
// theme accepts (e2e/fixtures/catalogue, built from the theme), runs through every mode the
// earlier reviews found bugs in: the light page, the dark page, a dark Card, filled Cards, forced
// colors, print, right to left and a 320px phone. The checks are what a reader needs from any
// component (text at 4.5:1, a state that shows, an edge, focus, a mirrored layout, nothing past its
// box), so a new component or appearance is checked without a test naming it.
//
// A failure names the cell: `cat-<mode>-<recipe>--<appearance>--<variant>--<state>` (`_` = default).
// A gap that is known and still open goes in KNOWN below with the reason, at its measured value.

// ── known and open ───────────────────────────────────────────────────────────────────────────────
// Cells a check leaves out, each with the reason and what was measured. Never lower a threshold for
// a cell: list it here, so the gap stays visible and a fix removes the line.

/** The components that paint no surface of their own (the typography, a Label, a MenuLabel). Their
 *  `filled` cells used to be left out of the text checks: `filled` gave them the text color of a
 *  fill of that appearance with no fill under it, 1.0 to 1.4:1 on the page. Body text and labels
 *  reach 4.5:1 in every appearance and variant, so those cells are checked like every other one:
 *  filled typography paints its own fill (e2e/filled-typography.spec.ts), and a filled Label,
 *  List or MenuLabel takes the text color an outline one of its appearance has in the same place
 *  (its appearance's text off a fill, the fill's text on one). The states sweep still leaves them
 *  out, as they have no state of their own. */
const SURFACELESS = ['text', 'title', 'sectionTitle', 'pageTitle', 'blockquote', 'list', 'listItem', 'label', 'menuLabel'];
/** A selector that matches no element: no filled text is left out of the text checks any more. */
const KNOWN_FILLED_TEXT = ':not(*)';

/** A Button, Badge, Chip or Kbd keeps its label on one line, so the 87-character label of the
 *  phone sweep runs past a 320px phone. Waiting on a decision: wrap the label, or end it in an
 *  ellipsis. Pinned at the most it was measured to run out (px), and the page width with them. A
 *  linked Badge or Chip runs out as far as the plain one. The Chip's label is set at 500 inside the
 *  Badge's inline padding since the one scale for sizes, 14px further (measured with that weight and
 *  padding on 2026-12-22; it was 380). */
const KNOWN_ONE_LINE_LABELS: Record<string, number> = { button: 402, badge: 285, chip: 394, kbd: 351, linkedBadge: 285, linkedChip: 394 };
const KNOWN_PHONE_PAGE_WIDTH = 694;

/** A read-only toggle (Checkbox, Radio, RadioGroup, Switch, SegmentedControl) keeps the colors of
 *  an editable one, the maintainer's pick (2026-12-18) over the 70% fade, which took its edge to
 *  2.2:1. The state is in aria-readonly, the default cursor and no hover; there is no native
 *  read-only look to follow (a native checkbox ignores `readonly`). */
const QUIET_ON_SCREEN = new Set(['checkbox--readOnly', 'radio--readOnly', 'radioGroup--readOnly', 'switch--readOnly', 'segmentedControl--readOnly']);

/** Gaps older than the painted-text sweep below, which found them (the released stylesheet
 *  measures the same). `items` matches `<recipe>--<variant>`, `part` the component the text sits in, and each state
 *  gives the ratio measured per appearance (`*`: any). A reading at or above it is not reported;
 *  one below it is: the gaps may shrink, never grow. */
type KnownPaintedGap = {
  modes: RegExp;
  items: RegExp;
  part?: string;
  rest?: Record<string, number>;
  hover?: Record<string, number>;
  pressed?: Record<string, number>;
};
/** Three levels deep (fill > outline Card > fill > outline Card > fill) what sits in the innermost
 *  fill keeps the colors it has in the outline Card around that fill. The stop that lets an outline
 *  surface on a fill start over, and a fill inside it hand its text color on again, is written out
 *  level by level in each rule of rules.css (`:not(:where(...))`) for two levels: its second clause
 *  (a fill, an outline surface, a fill, an outline surface, then anything) reaches into the third
 *  fill too. Two levels (fill > outline Card > fill) hold.
 *
 *  At rest that is a gap: the typography, a Link, a Label, a field's messages, a Breadcrumb, a
 *  Table, an outline NavLink or MenuItem and every ghost component but a toggle keep their own text
 *  on the third fill (1.0 to 4.18:1: an accent Text on the danger fill 1.43:1, a ghost Button
 *  4.15:1; measured 2026-12-19 on every light fill). Waiting on a decision: a stop that holds at any
 *  depth, or two levels as the documented limit. Pinned per fill at the lowest reading (`floor`)
 *  and at the number of readings under 4.5:1 the gap covers in the mode (`count`): the gap may
 *  shrink, never grow. Measured 2026-12-28 on 67bb7d0e: 1259 on every fill but the warning one,
 *  453 on that; lowest 1.0:1 on every fill. 67bb7d0e grew them by 33 (12 on the warning fill) and
 *  by nothing else: a filled Label, List and MenuLabel, which paint no fill, now stop in the third
 *  fill as an outline one does (the documented two-level stop), where they took the fill's text
 *  before. The new readings are exactly the filled cells of the deep catalogue, each under 4.5:1 on
 *  that fill: `list--<appearance>--filled` (8 appearances x 2 items), `label--<appearance>--filled`
 *  (8) and `menuLabel--{_,<appearance>}--filled` (9); on the warning fill only the tertiary,
 *  success and info ones (4 x 3). Read by diffing the readings under the rules.css of 417033d3 and
 *  of 67bb7d0e: none went away. Before it every fill read 1226 and the warning one 441; the pins
 *  were 1227 to 1229 and 449 (measured 2026-12-25 on 499d1393, loose by one to three, eight on
 *  the warning fill). 1.15.1 had 1234 to 1237 (1236 on the warning fill) and a lowest of 1.05:1 on the success
 *  fill, 1.07:1 on the others (measured 2026-12-24 on db127d8d and 62e2b44e). The floor fell
 *  because the light secondary text is now the secondary fill's own gray (neutral-600, where the
 *  text was 51%): the description of a secondary filled Field reads 1.0:1 on its fill in every
 *  third fill, and on the secondary third fill every secondary text does too. The warning count
 *  fell because that fill is now amber under dark text, where most text kept dark reads.
 *
 *  Under the pointer and pressed it is no gap: a part in the third fill steps from the surface of
 *  the outline Card around that fill (the fill hands on that Card's step surface, rules.css), so it
 *  paints the tint it paints in that Card, under its own text, and a selected or current surface
 *  keeps its own tint (checked below). Measured 2026-12-24 on 62e2b44e and 2026-12-25 on
 *  499d1393: no reading under 4.5:1 hovered or pressed in any of the eight fills, where 1.15.1 had
 *  51 and 51 in each (the counts pinned before the one scale for hover steps; lowest 1.1:1 on the
 *  ink fill, 2.53:1 on the secondary one, 3.69 to 4.18:1 on the others) and c4037df0, which stepped
 *  from the fill itself, 99 and 120 on the ink fill, 162 and 243 on the secondary one, 180 and
 *  none on the success one, 54 and none on the info one. So the gap covers the rest state only: a
 *  text under 4.5:1 hovered or pressed in a third fill fails like any other, and b-hover.spec.ts
 *  ("In a fill nested three levels deep") checks the steps themselves.
 *  A later fix may move the rest readings: a pin is a ceiling on the count and a floor on the
 *  ratio, so a reading that improves keeps it valid, and a re-pin reads the new values from the
 *  `measured` annotation of each deep test. */
const DEEP_FILL_ITEMS = /--ghost$|^(text|title|sectionTitle|pageTitle|blockquote|list|listItem|label|menuLabel|link|breadcrumb|table|field|navLink|menuItem)--/;
type DeepPin = { floor: number; count: number };
// 1226 + 33 filled Label, List and MenuLabel cells that keep the two-level stop since 67bb7d0e
// (441 + 12 on the warning fill); see the comment above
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

/** No hover or pressed tint is pinned: an interactive item keeps its text at 4.5:1 under the
 *  pointer and pressed, in every appearance and variant, on the page, a dark Card and every fill
 *  (the maintainer's decision, 2026-12-19, which ended the tint-step gaps of 1.13.2). */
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

/** A `<caption>` is drawn outside its table's box: the browser paints the table's background on
 *  the table grid only, and the caption sits on the surface around the table (a filled Table on the
 *  light page shows its caption on white above the dark grid). Hit-testing and the element's box
 *  still count the caption inside the `<table>`, so axe takes the table's fill for the caption's
 *  background (it read the caption of the default filled Table, #0a0a0a on the white page, as
 *  "on #171717"). This paints under each caption in the scope what the browser draws there: the
 *  caption's own background over the backgrounds of its ancestors but its own table (a table it is
 *  nested in counts), on the white canvas. The caption's color is left as it is, so axe then reads
 *  that color on the surface a reader sees it on, and a caption that does not reach 4.5:1 there
 *  still fails. */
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

// ── text on what is painted under it: at rest, under the pointer, pressed ──────────────────────────
// axe reads the color under a text from the computed styles. Where the surface is a pseudo-element
// (the selected segment of a SegmentedControl, drawn by the control's ::before at its anchor) it
// cannot tell, and returns the text as `incomplete`, which the sweep above does not count: a ghost
// SegmentedControl on a fill showed its selected label at 1.6 to 2.2:1 unnoticed. And axe sees the
// page at rest, so the tints a component paints under the pointer and while pressed were never
// measured (a ghost field or Accordion row on the ink fill fell to 1.04:1 on hover).
// Here every text of every entry is measured against the color the browser paints under it: the
// most common pixel of its line box (or of a field's content box) in a screenshot. The pointer and
// the press are forced on one control of each cell at a time (`:hover`, then `:hover` with
// `:active`, through the DevTools protocol), on the control and every part around it in its cell,
// as a real pointer over the control sets them.

/** What a reader points at and presses: controls, links, an Accordion row, a body row of a Table. */
const POINTABLE = 'a[href], button, input:not([type=hidden]), select, textarea, summary, tbody > tr';

const PAINTED_MODES = ['light', 'dark', 'raised', ...APPEARANCE_NAMES.map(a => `fill-${a}`), ...APPEARANCE_NAMES.map(a => `fill-dark-${a}`)];

/** A text of a cell: its color (with the opacity it is drawn at), its boxes on the page and the
 *  component it sits in (its first `vane-` class). */
type PaintedText = { cell: string; part: string; text: string; ink: number[]; boxes: Box[] };

/** Lays the cells out four to a row (the catalogue's single column made pages 200,000px tall to
 *  screenshot) and lets a pass leave out the cells it does not read. Colors do not depend on where
 *  a cell sits; the sweep checks every cell still sits on the surface of its mode. */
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

/** Every text of the shown cells of a scope, but the cells `skip` names and disabled ones (WCAG
 *  1.4.3 leaves out the text of an inactive component). */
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

/** Each text against the color painted under it: screenshots of the page one viewport at a time,
 *  and the most common pixel of the text's boxes (the glyphs cover a minority of a line box). */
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

/** Forces pseudo-classes on the n-th control of every cell of a scope and the parts around it in
 *  its cell, and leaves out the cells with no n-th control. Returns the forced nodes, for `release`. */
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

/** Reads a mode at rest, then with the pointer on (and pressing) the first, second... control of
 *  every cell. Returns each text below 4.5:1, with the state it was read in. */
async function readTints(page: Page, mode: string, { only, states = ['rest', 'hover', 'pressed'] }: { only?: string; states?: string[] } = {}) {
  // no cell is left out: a filled MenuLabel takes the text color an outline one has in the same
  // place, the fill's text on a fill, on a primary fill too (its default cell there was left out
  // while its filled text was another appearance's)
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

  // the selected segment of a SegmentedControl is drawn by the control's ::before (anchor
  // positioning), which axe cannot see: each label against the surface painted under it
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

  // A Table's caption renders outside the table's box, on the surface around it, so a filled
  // Table's caption takes the text color of that surface, as a Text there reads (the system review,
  // round 2). It took the fill's text color, 1.0 to 4.25:1 on the page, a dark Card and the fills
  // (KNOWN_CAPTION pinned it until 2026-12-25; table-caption.spec.ts checks the colors themselves).
  // Every caption of every Table entry, at rest, on the page, a dark Card, every fill and a fill in
  // a fill (refill-*). Three levels deep a caption is part of KNOWN_DEEP_FILL with every Table text.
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

  // A surface that paints its own background on a fill (an outline Card) starts over, and a fill
  // inside it hands its own text color on again: what sits in that fill reads as on any fill. The
  // stop is written into each rule level by level, so it is measured at two levels (fill > outline
  // Card > fill) and three (fill > outline Card > fill > outline Card > fill), with every entry in
  // the innermost fill, at rest, under the pointer and pressed. The outer fills are of another
  // appearance (CatalogueFixtures), so colors taken from them would show.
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
        // the third level is a known gap at rest (KNOWN_DEEP_FILL): it may cover fewer texts, never
        // more; under the pointer and pressed it covers none
        const pin = KNOWN_DEEP_FILL[fill];
        if (depth === 'deep' && pin) {
          expect({ rest: known.rest, hover: known.hover, pressed: known.pressed }, 'texts under 4.5:1 that a known gap covers, more than measured')
            .toEqual({ rest: Math.min(known.rest, pin.rest.count), hover: 0, pressed: 0 });
        }
      });
    }
  }

  // A selected or current item paints a surface of its own at rest: the selected segment of a
  // SegmentedControl, an active NavLink, a current MenuItem. In the third fill too its label reads
  // on that surface, which the known gap above (KNOWN_DEEP_FILL, a count per fill) must not hide:
  // in 1.15.1 every one of them read 7.26:1 or more there, in every appearance and variant. Only a
  // ghost NavLink or MenuItem is left out: it paints no surface when active or current (its weight
  // shows the state), so its label sits on the fill in its own text color as the resting one does,
  // part of that gap since before 1.15.1 (1.05 to 4.18:1, the same in 1.15.1 and since).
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
      // 9 appearances: a SegmentedControl in 4 variants and 4 enabled states, a NavLink and a
      // MenuItem in 3 variants, each with one label on its selected or current surface
      expect(cells.length).toBeGreaterThanOrEqual(198);
      expect(reads.map(r => r.cell).sort()).toEqual([...cells].sort());
      const low = reads.filter(r => r.ratio < 4.5)
        .map(r => `${r.cell} ${r.part}: "${r.text}" ${r.ratio}:1, text rgb(${r.ink.slice(0, 3).join(', ')}) on rgb(${r.under.join(', ')})`);
      expect(low, 'a selected or current label under 4.5:1 on the surface it paints').toEqual([]);
    });
  }
});

// ── a pressed step beyond the hover ─────────────────────────────────────────────────────────────
// A control that paints a tint under the pointer paints another one while pressed, further from its
// rest color and the same way: darker after darker, lighter after lighter. A press that paints the
// hover tint again (a status outline Button in the light scheme, a NavLink, a linked Card, Chip or
// Badge, an Accordion row), or the rest color (a dark accent or danger outline Button), shows the
// reader nothing on the press. Read on what is painted, as the text above: the most common pixel of
// the control's box inside its edge, at rest, with `:hover` forced and with `:hover` and `:active`,
// on the control and every part around it in its cell. A Table row tints under the pointer but is
// not pressed (a click on it does nothing), and a disabled or loading control takes the pointer (to
// show not-allowed and a Tooltip) but paints no tint under it or pressed (native-states.spec checks
// that), so they are left out. A control whose paint the pointer does not change is not read either
// (a read-only field: its own describe below checks it keeps its paint pressed too). The
// fields are in: a ghost or filled field paints a hover tint, so its press is a step beyond it too.

/** The least step between the hover and the pressed paint (luminance contrast): just under the
 *  primary outline Button's in the light scheme (#f5f5f5 to #ededed, 1.07:1), the smallest press
 *  step the library drew on 2026-12-19. */
const MIN_PRESS_STEP = 1.06;

/** The box of the n-th pointable control of every shown cell of a scope, inside its edge (3px in,
 *  past a 1px border or ring and the curve of a corner) and inside the parts that clip it. Read
 *  through `readPainted` with no ink, so `under` is the color painted there. */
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

/** Reads the paint of each control of a mode at rest, under the pointer and pressed, one control
 *  of every cell at a time. Returns the controls whose press is no step beyond their hover, and how
 *  many controls paint a hover step at all. */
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

// ── a read-only field under the pointer and pressed ──────────────────────────────────────────────
// A read-only field keeps its look under the pointer and while pressed: its value can be selected,
// so it takes the pointer, but it takes no input, and a step under the pointer would say it does.
// The pressed-step sweep above leaves out a control whose paint the pointer does not change, so a
// read-only field that kept its rest paint under the pointer and took a step when pressed slipped
// through: a ghost one on a fill held the fill's hover step at rest and under the pointer and took
// the fill's pressed step (`<Card accent filled><Input ghost readOnly /></Card>`: oklch(0.488 0.243
// 264.4) at rest and hovered, oklch(0.424 0.199 265.6) pressed, measured 2026-12-19). Read on every
// read-only Input, Select and Textarea of the catalogue (plain, with sections and in a Field), in
// every appearance and variant, on the page, a dark Card and every fill in both schemes, with
// `:hover` and then `:hover` and `:active` forced on the field and the parts around it in its cell:
// the paint under the field (its background over those around it), its text color and its line.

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

// ── a surface on a fill ──────────────────────────────────────────────────────────────────────────
// On a fill, what paints no surface of its own takes the fill's text color. A surface that paints
// its own background inside the fill (an outline Card, an outline Alert, a Popup rendered in place)
// starts over: what sits in it looks as it does in a Card on the page. A rule that reaches through
// it turned a danger Text, a ghost Button and an accent NavLink in such a Card into plain ink.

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

// ── states on screen ─────────────────────────────────────────────────────────────────────────────
// A state the theme accepts (disabled, invalid, read-only) or a recipe draws (checked, active, open)
// changes what the component looks like. One that changes nothing is a prop that does nothing.
//
// A state shown by its text weight alone (a ghost NavLink that is active, a ghost MenuItem that is
// the current page: 600 against 400) shows only where the page's font has a face for that weight or
// the browser makes one up. CI's browser image has neither DejaVu nor Inter, so the harness's
// `ui-sans-serif, system-ui, sans-serif` resolves to a font with a regular face only (WenQuanYi Zen
// Hei), and the browser makes up no bold face for 600 there: it draws exactly like 400 (with the
// image's font folders here, 400 to 700 drew alike and 800 did not). Such a cell is checked by its
// computed styles instead, and only when the page shows that its font draws the two weights the
// same (`weightOnlyState`); it is recorded in an annotation and a notice in the log.
//
// Only a step across the line between 500 and 600 is let off (the lighter weight 500 or less, the
// heavier 600 or more), and only when the page draws the text alike at both weights, pixel for
// pixel. In a font with faces on both sides of that line, a weight of 500 or less draws a face of
// 500 or less and one of 600 or more a face of 600 or more (in Inter or Segoe UI, 600 draws the
// semibold face), so such a step draws with two faces. A font with a regular face only draws it
// with one face, and shows it only where the browser makes up a bold face, which Chromium does for
// a weight more than 200 above the face's own: in CI's WenQuanYi Zen Hei (a 500 face) 600 and 700
// draw like 400 and 800 does not; in a 400 face (IPAGothic, Unifont, also in CI's image) 600 draws
// like 400 and 700 draws apart. A step on one side of the line (400 to 500, 600 to 700) is never
// let off. The check compares the pixels of the fonts it runs with: to see what CI sees, run it
// with CI's fonts (`.claude/rules/e2e-testing.md`).

/** A text of a state cell whose weight is all that changed: the two weights and the font family it
 *  asks for (`weightOnlyState` adds the fonts the page drew it in). */
type WeightOnly = { text: string; from: string; to: string; family: string };

/** Whether a state cell's only change is one its font cannot draw: in the computed styles of every
 *  element of the cell and of their ::before, ::after, ::marker and ::placeholder, the one property
 *  that differs from the base is `font-weight` (custom properties are left out: they paint nothing
 *  themselves), a shown text changed weight, every shown text that did went from a weight of 500 or
 *  less to one of 600 or more (or back), and each of them draws the same at both weights in its own
 *  font, rendered in the page (canvas pixels and advance width). Null otherwise: a cell whose styles
 *  equal its base's, or differ in anything else, or whose step stays on one side of the line
 *  between 500 and 600, or whose font draws the two weights apart, is not let off. */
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
        // the text this box draws: its own text nodes or a field's value, a pseudo-element's quoted
        // content, a placeholder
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
    // a step across the line between 500 and 600, which a font with faces on both sides of it
    // draws with two faces (see above)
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
    // two renders of the same cell match to the bit, so a light tint (the gray of a read-only
    // field, 10 steps off white) counts as a change here; it has to cover at least 50 pixels (a
    // 7px square), so an antialiased edge or a caret is not a state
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
      // the CI reporter prints a passing test's output but not its annotations; a line of its own
      // that starts with ::notice is a notice on the GitHub Actions run
      console.log(`\n::notice title=Catalogue state shown by weight alone::${note}`);
      continue;
    }
    same.push(`${cell.id} (${changed}px)`);
  }
  expect(same).toEqual([]);
});

// ── forced colors ────────────────────────────────────────────────────────────────────────────────
// A Windows contrast theme repaints every color in a few system colors and drops shadows and
// gradients. Whatever showed a state, an edge or focus with them is gone unless the library draws
// it again. Read in pixels, with a light and a dark system palette, on a light and a dark page.

/** The states a reader must be able to tell from the base. A read-only field looks like an editable
 *  one in forced colors, which the browser does too for native fields. */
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

/** Puts keyboard focus on the first focusable element of a cell by pressing Tab from the stop
 *  before it; returns false when the cell has nothing focusable. */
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
          // a state shows when it repaints at least 8% of the control, or most of its ink (text that
          // turns GrayText): more than a change of text weight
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

// ── print ────────────────────────────────────────────────────────────────────────────────────────
// A browser prints backgrounds only where `print-color-adjust: exact` asks for them, on white paper,
// and in the light scheme. Read from the computed styles under print media: the text of every
// entry against what prints under it, and every state against its base, on paper as on screen.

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
      // a <caption> is drawn outside its table's box, on the surface around the table (paper
      // under a filled Table): the table's own background is not under it, a table it is nested
      // in is
      const outside = el?.closest('caption')?.parentElement;
      for (let node = el; node; node = node.parentElement) {
        if (node === outside) continue;
        // a SegmentedControl draws its selected surface as its own ::before, above its track and
        // under the checked segment
        if (node.classList.contains('vane-segmented-control') && el?.closest('.vane-segmented-control-item:has(> :checked)')) {
          const surface = printedBg(node, '::before');
          if (surface) { layers.push(surface); if (surface[3] >= 1) break; }
        }
        const bg = printedBg(node);
        if (bg) { layers.push(bg); if (bg[3] >= 1) break; }
      }
      return layers.reduceRight<Rgba>((base, layer) => over(layer, base), paper);
    };
    /** What a cell looks like: per element its text color, background, edge and opacity, once as
     *  the screen shows it and once as it prints. */
    const look = (cell: Element, print: boolean) => Array.from(cell.querySelectorAll('*'), el => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return '';
      const bg = print ? (printedBg(el) ?? 'none') : cs.backgroundColor;
      const edge = ['Top', 'Right', 'Bottom', 'Left'].map(side => {
        const width = cs.getPropertyValue(`border-${side.toLowerCase()}-width`);
        return width === '0px' ? '' : `${width} ${cs.getPropertyValue(`border-${side.toLowerCase()}-color`)}`;
      }).join('|');
      // backgrounds and shadows print only where print-color-adjust asks for them (Chromium prints
      // a box-shadow anyway; other engines drop it with the backgrounds)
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

// ── right to left ────────────────────────────────────────────────────────────────────────────────
// Under `dir="rtl"` a component is the mirror image of itself: every box it draws, and every line
// of its text, sits where the LTR one sits measured from the other edge. Drawings inside an svg are
// not compared (a check mark is not mirrored), the svg box is.

test('every entry mirrors under dir="rtl"', async ({ page, testPage }) => {
  test.setTimeout(180_000);
  await open(page, testPage, 'rtl');
  const off = await page.evaluate(() => {
    // Inline boxes and the words of a line are left out: bidi orders a run of Latin words in an RTL
    // line left to right, as it should. What must mirror is every other box, and where the text of
    // each one sits in it (the extent of its lines).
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

// ── phone ────────────────────────────────────────────────────────────────────────────────────────
// Every component with a long label at 320px: nothing runs out of its box, and the page does not
// scroll sideways.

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
