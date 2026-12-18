import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Locator, type Page } from './base';
import { boxIn, changedPixels, edgeInk, inkShare, pixel, shot } from './pixels';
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

/** `filled` on a component that paints no surface of its own (the typography, a Label, a MenuLabel)
 *  is the text color of a fill of that appearance, for text placed on such a fill. On the page it
 *  is that light text on the page color (1.0 to 1.4:1), on purpose. */
const SURFACELESS = ['text', 'title', 'sectionTitle', 'pageTitle', 'blockquote', 'list', 'listItem', 'label', 'menuLabel'];
const KNOWN_FILLED_TEXT = SURFACELESS.map(r => `[data-cat="${r}"][data-cat-variant="filled"]`).join(', ');
/** On a fill of its own appearance that text is where it belongs, and is checked there (it measured
 *  4.52 to 5.25:1): only the cells of another appearance are left out. The default appearance is
 *  checked on the primary fill. */
const knownFilledTextOn = (mode: string) => {
  const fill = /^fill-(\w+)$/.exec(mode)?.[1];
  if (!fill) return KNOWN_FILLED_TEXT;
  const own = fill === 'primary' ? ':not([data-cat-appearance="primary"], [data-cat-appearance=""])' : `:not([data-cat-appearance="${fill}"])`;
  return SURFACELESS.map(r => `[data-cat="${r}"][data-cat-variant="filled"]${own}`).join(', ');
};

/** A Button, Badge, Chip or Kbd keeps its label on one line, so the 87-character label of the
 *  phone sweep runs past a 320px phone. Waiting on a decision: wrap the label, or end it in an
 *  ellipsis. Pinned at the most it was measured to run out (px), and the page width with them. */
const KNOWN_ONE_LINE_LABELS: Record<string, number> = { button: 402, badge: 285, chip: 380, kbd: 351 };
const KNOWN_PHONE_PAGE_WIDTH = 694;

/** A read-only toggle (Checkbox, Radio, RadioGroup, Switch, SegmentedControl) keeps the colors of
 *  an editable one, the maintainer's pick (2026-12-18) over the 70% fade, which took its edge to
 *  2.2:1. The state is in aria-readonly, the default cursor and no hover; there is no native
 *  read-only look to follow (a native checkbox ignores `readonly`). */
const QUIET_ON_SCREEN = new Set(['checkbox--readOnly', 'radio--readOnly', 'radioGroup--readOnly', 'switch--readOnly', 'segmentedControl--readOnly']);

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

test.describe('text contrast', () => {
  test.describe.configure({ timeout: 180_000 });
  const FILLS = APPEARANCE_NAMES.map(a => `fill-${a}`);
  for (const mode of ['light', 'dark', 'raised', ...FILLS]) {
    test(`every component's text reaches 4.5:1 (${mode})`, async ({ page, testPage }) => {
      await open(page, testPage, mode);
      const results = await new AxeBuilder({ page })
        .include(`[data-testid="cat-page-${mode}"]`)
        // WCAG 1.4.3 leaves out the text of an inactive component
        .exclude('[data-cat-state="disabled"]')
        .exclude(knownFilledTextOn(mode))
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
    if (changed < 50) same.push(`${cell.id} (${changed}px)`);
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
      for (let node = el; node; node = node.parentElement) {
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
