import { test, expect, type Locator, type Page } from './base';
import { findSpills } from './spills';
import { decodePng } from './pixels';

// The phone pass. Most specs run at the default 1280px viewport, so a component that only breaks
// on a phone (a label that cannot wrap, a control that cannot shrink, a token wider than the
// column) passed every check until someone opened it on a phone. These tests render at the two
// common phone widths and report anything that runs out of its box.

const PHONES = [320, 375];

// Intentional cases the component check leaves alone, each with the reason. `match` is found in the
// owner or the part that runs out of it.
const ALLOWED: { match: string; reason: string }[] = [
  {
    match: 'button[data-testid="text-run-wrapped',
    reason: 'a Button set to 120px with a 40-character label: a Button label stays on one line, so it runs '
      + 'past a fixed width. The fixture checks the text trim of a long run.',
  },
  {
    match: 'code[data-testid="nc-code-nowrap"]',
    reason: 'whitespaceNowrap asks for one line, so a 35-character import runs past a 238px column; how far '
      + 'depends on the monospace font (Firefox: 11px). The fixture checks that it stays on one line.',
  },
];

const isAllowed = (s: { owner: string; content: string }) =>
  ALLOWED.some(a => s.owner.includes(a.match) || s.content.includes(a.match));

test.describe('every fixture at phone widths', () => {
  // the whole harness: every fixture section but the ones drawn only when a spec names them
  // (FocusRingFixtures, InvalidFieldFocusFixtures, FillToggleFixtures) and the catalogue, whose
  // own `phone` sweep runs every component at 320px (see "Fixture sections" in e2e-testing.md)
  for (const width of PHONES) {
    test(`no component's own text or parts run out of it at ${width}px`, async ({ page, testPage }) => {
      test.slow();
      await page.setViewportSize({ width, height: 800 });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="variant-inherit"]', { state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      const spills = (await page.evaluate(findSpills, { selector: '#root', scope: 'components' as const }))
        .filter(s => !isAllowed(s));
      expect(spills).toEqual([]);
    });
  }
});

test.describe('phone layouts', () => {
  // blocks built the way a page lays out content on a phone (fixtures/phone-fixtures.tsx)
  test.use({ sections: ['PhoneFixtures'] });

  for (const width of PHONES) {
    test(`nothing is wider than its box at ${width}px`, async ({ page, testPage }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(testPage);
      await page.waitForSelector('[data-testid="phone-section"]');
      await page.evaluate(() => document.fonts.ready);
      const spills = await page.evaluate(findSpills, { selector: '[data-testid="phone-section"]', scope: 'all' as const });
      expect(spills).toEqual([]);
      // and the page does not scroll sideways
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(width);
    });
  }
});

// ── Content stress (fixtures/phone-fixtures.tsx, ContentStressFixtures) ──────
//
// Content as long and as varied as real content gets: URLs, API keys, long compound words and CJK
// text in every component that shows text, values longer than their field, Vietnamese capitals with
// stacked marks under truncation, an ordered list that counts past 999, and an open Tooltip and
// Menu. What a phone reader needs from each: the text breaks inside the box that shows it, nothing
// that should wrap is cut off unread, and the page does not scroll sideways.

/** Boxes under the selector (and open popups) that cut their content although nothing asks them to:
 *  their content is wider than they are, and they are not a field, a scroll box meant to scroll
 *  sideways, or text that ends in an ellipsis or a line clamp on purpose. */
function findCutContent(selector: string) {
  const cut: { box: string; scrollWidth: number; clientWidth: number }[] = [];
  const boxes = [
    ...Array.from(document.querySelectorAll(`${selector} *`)),
    ...Array.from(document.querySelectorAll('.vane-popup *')),
  ];
  for (const el of boxes) {
    const s = getComputedStyle(el);
    if (s.overflowX === 'visible' || s.display === 'none') continue;
    if (el.matches('input, textarea, select, option, svg *')) continue;
    if (s.textOverflow === 'ellipsis' || el.matches('[class*="line-clamp-"], .vane-list-item-clamp')) continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      const id = el.getAttribute('data-testid');
      const vane = Array.from(el.classList).find(c => c.startsWith('vane-'));
      cut.push({ box: `${el.tagName.toLowerCase()}${id ? `[data-testid="${id}"]` : ''}${vane ? `.${vane}` : ''}`, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
  }
  return cut;
}

/** How many pixels differ clearly between two screenshots of the same area. */
async function differingPixels(page: Page, a: Buffer, b: Buffer): Promise<number> {
  return page.evaluate(async ([srcA, srcB]) => {
    const read = async (src: string) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const [da, db] = await Promise.all([read(srcA), read(srcB)]);
    let n = 0;
    for (let i = 0; i < da.length; i += 4) {
      if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 96) n++;
    }
    return n;
  }, [`data:image/png;base64,${a.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`]);
}

/** Screenshots of an area with and without a temporary style on an element: how many pixels it changes. */
async function changedBy(page: Page, el: Locator, clip: { x: number; y: number; width: number; height: number }, style: Record<string, string>): Promise<number> {
  const before = await page.screenshot({ clip });
  await el.evaluate((node, style) => {
    for (const [prop, value] of Object.entries(style)) (node as HTMLElement).style.setProperty(prop, value, 'important');
  }, style);
  const after = await page.screenshot({ clip });
  await el.evaluate((node, style) => {
    for (const prop of Object.keys(style)) (node as HTMLElement).style.removeProperty(prop);
  }, style);
  return differingPixels(page, before, after);
}

test.describe('content stress', () => {
  test.use({ sections: ['ContentStressFixtures'] });

  const open = async (page: Page, testPage: string, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(testPage);
    await page.waitForSelector('[data-testid="content-stress-section"]');
    await page.evaluate(() => document.fonts.ready);
  };

  for (const width of PHONES) {
    test(`long tokens, CJK text and long values stay in their boxes at ${width}px`, async ({ page, testPage }) => {
      await open(page, testPage, width);
      const spills = await page.evaluate(findSpills, { selector: '[data-testid="content-stress-section"]', scope: 'all' as const });
      expect(spills).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), 'the page scrolls sideways').toBeLessThanOrEqual(width);
    });

    test(`nothing that should wrap is cut off, in the page, an open Tooltip and an open Menu, at ${width}px`, async ({ page, testPage }) => {
      await open(page, testPage, width);
      expect(await page.evaluate(findCutContent, '[data-testid="content-stress-section"]')).toEqual([]);

      await page.locator('[data-testid="stress-tooltip-trigger"]').focus();
      const tooltip = page.locator('[role="tooltip"]');
      await expect(tooltip).toBeVisible();
      expect(await page.evaluate(findCutContent, '[role="tooltip"]'), 'the tooltip').toEqual([]);
      const tip = await tooltip.boundingBox();
      expect(tip!.x).toBeGreaterThanOrEqual(0);
      expect(tip!.x + tip!.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');

      await page.locator('[data-testid="stress-menu-trigger"]').click();
      const menu = page.getByRole('menu');
      await expect(menu).toBeVisible();
      expect(await page.evaluate(findCutContent, '[role="menu"]'), 'the menu').toEqual([]);
      const box = await menu.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    });

    test(`a Select's long value stays inside the field, before its chevron, at ${width}px`, async ({ page, testPage }) => {
      await open(page, testPage, width);
      for (const select of [
        page.locator('[data-testid="stress-select"]'),
        page.locator('select[data-testid="stress-field-select"]'), // a Field passes the test id to its control
      ]) {
        await select.scrollIntoViewIfNeeded();
        const field = (await select.boundingBox())!;
        const chevron = (await select.locator('~ .vane-select-chevron').boundingBox())!;
        // from just before the chevron to 12px past the field's border: the value draws nothing
        // there. Not to the screen's edge: WebKit's overlay scrollbar fades in there after a
        // scroll and out again while the two screenshots are taken.
        const right = Math.min(width, field.x + field.width + 12);
        const clip = { x: chevron.x - 2, y: field.y, width: right - (chevron.x - 2), height: field.height };
        expect(await changedBy(page, select, clip, { color: 'transparent' }), 'the value shows under the chevron or past the border').toBe(0);
      }
    });
  }

  /** The innermost boxes that clip text in each `[data-stress-marks]` element, compared with and
   *  without their clipping at the start of their first line and in the 8px above it. */
  const stressMarksCut = async (page: Page) => {
    // the innermost boxes that clip text inside each marked element: the element itself, or the
    // label, segment or list item text inside it
    const targets = await page.evaluate(() => {
      const names: string[] = [];
      for (const root of Array.from(document.querySelectorAll('[data-stress-marks]'))) {
        const clips = (n: Element) => getComputedStyle(n).overflowX !== 'visible' && !!n.textContent?.trim();
        const boxes = [root, ...Array.from(root.querySelectorAll('*'))].filter(clips)
          .filter(n => !Array.from(n.querySelectorAll('*')).some(clips));
        boxes.forEach((n, i) => {
          const name = `${root.getAttribute('data-stress-marks')}${boxes.length > 1 ? `-${i + 1}` : ''}`;
          n.setAttribute('data-marks-target', name);
          names.push(name);
        });
        if (boxes.length === 0) names.push(`${root.getAttribute('data-stress-marks')}: nothing clips its text`);
      }
      return names;
    });
    expect(targets.filter(t => t.includes(':'))).toEqual([]);
    expect(targets.length).toBeGreaterThan(10);
    const cut: string[] = [];
    for (const name of targets) {
      const target = page.locator(`[data-marks-target="${name}"]`);
      await target.scrollIntoViewIfNeeded();
      const area = await target.evaluate((node) => {
        const r = node.getBoundingClientRect();
        const lh = parseFloat(getComputedStyle(node).lineHeight) || r.height;
        // the start of the first line and the room above it: the ellipsis at the end is not compared
        return { x: r.left, y: r.top - 8, width: r.width / 2, height: 8 + Math.min(r.height, lh) / 2 };
      });
      // without the overflow clip and without the clip path a clamp takes the sides and the bottom back with
      const changed = await changedBy(page, target, area, { overflow: 'visible', 'clip-path': 'none' });
      if (changed > 0) cut.push(`${name}: ${changed} pixels of its marks are cut`);
    }
    return cut;
  };

  test('truncated and clamped text keeps the marks stacked above its first line', async ({ page, testPage }) => {
    await open(page, testPage, 375);
    expect(await stressMarksCut(page)).toEqual([]);
  });

  // the same check on the path of an engine without overflow-clip-margin (WebKit), in the engines
  // that have the property (see withoutClipMargin below)
  test('truncated and clamped text keeps the marks stacked above its first line where the engine has no overflow-clip-margin', async ({ page, testPage }) => {
    await open(page, testPage, 375);
    test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
    expect(await stressMarksCut(page)).toEqual([]);
  });

  for (const width of PHONES) {
    test(`the numbers of an ordered list past 999 stay inside the list at ${width}px`, async ({ page, testPage }) => {
      await open(page, testPage, width);
      for (const testid of ['stress-ordered-list', 'stress-ordered-list-long', 'stress-ordered-roman']) {
        const out = await page.locator(`[data-testid="${testid}"]`).evaluate((ol) => {
          const roman = (n: number) => {
            const table: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
            let s = '';
            for (const [v, r] of table) while (n >= v) { s += r; n -= v; }
            return s;
          };
          const list = ol as HTMLOListElement;
          const style = getComputedStyle(list).listStyleType;
          const ctx = document.createElement('canvas').getContext('2d')!;
          const left = list.getBoundingClientRect().left;
          return Array.from(list.children).map((li, i) => {
            const n = list.start + i;
            const marker = `${style === 'lower-roman' ? roman(n) : n}. `;
            const s = getComputedStyle(li);
            ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
            const markerLeft = li.getBoundingClientRect().left - ctx.measureText(marker).width;
            return { marker, by: Math.round(left - markerLeft) };
          }).filter(m => m.by > 0);
        });
        expect(out, `${testid}: markers past the start of the list`).toEqual([]);
      }
    });
  }
});

// ── Marks above truncated and clamped text (fixtures/phone-fixtures.tsx, TruncatedMarksFixtures) ──
//
// Hidden overflow clips at the box, and the box of a truncated line is its line height: the marks
// Vietnamese stacks above its capitals (Ẩ, Ổ) reach past a tight line and are cut, so "Ẩn" reads
// "Ấn". A heading takes the line of the screen's width (a PageTitle at md is 28px on a phone and 32px
// on a tablet), a panel's Title the panel's line and a Text in an Alert the Alert's, so every size is
// drawn on a phone, a tablet and a desktop. What a reader needs: no pixel of a mark above the first
// line is cut, in every engine, by the text's own clip or by a box around it (the content of an
// open Accordion, which clips while it animates its height). An engine without overflow-clip-margin
// (WebKit) clips the box as hidden overflow does, at the line box; the second test takes that path
// in the engines that have the property, so the check of that path runs wherever the spec runs.

const MARK_WIDTHS = [
  { device: 'phone', width: 375 },
  { device: 'tablet', width: 820 },
  { device: 'desktop', width: 1280 },
] as const;

/** In the page: marks the innermost boxes that clip text inside each `[data-marks]` element (the
 *  element itself, or a span inside it that cuts its text) with `data-marks-target`, and returns
 *  their names. A root in which nothing clips its text comes back as `<name>: ...`. */
function markTargets(): string[] {
  const names: string[] = [];
  for (const root of Array.from(document.querySelectorAll('[data-marks]'))) {
    const clips = (n: Element) => getComputedStyle(n).overflowX !== 'visible' && !!n.textContent?.trim();
    const boxes = [root, ...Array.from(root.querySelectorAll('*'))].filter(clips)
      .filter(n => !Array.from(n.querySelectorAll('*')).some(clips));
    boxes.forEach((n, i) => {
      const name = `${root.getAttribute('data-marks')}${boxes.length > 1 ? `-${i + 1}` : ''}`;
      n.setAttribute('data-marks-target', name);
      names.push(name);
    });
    if (boxes.length === 0) names.push(`${root.getAttribute('data-marks')}: nothing clips its text, so it is not truncated`);
  }
  return names;
}

/** In the page: the stylesheets as an engine without overflow-clip-margin reads them. Each
 *  @supports block that asks for the property applies as it would there (the property taken as
 *  unsupported, the rest of the condition asked of the engine): it is dropped, or its rules apply
 *  unconditionally where the condition then holds (a `not (overflow-clip-margin: ...)` fallback).
 *  A declaration of the property outside such a block is dropped, as such an engine drops it when
 *  it parses. Returns false, changing nothing, in an engine that has no overflow-clip-margin. */
function withoutClipMargin(): boolean {
  if (!CSS.supports('overflow-clip-margin', '1px')) return false;
  type Parent = CSSStyleSheet | CSSGroupingRule;
  const visit = (parent: Parent) => {
    const rules = parent.cssRules;
    for (let i = rules.length - 1; i >= 0; i--) {
      const rule = rules[i];
      if (rule instanceof CSSSupportsRule && /overflow-clip-margin/i.test(rule.conditionText)) {
        const condition = rule.conditionText.replace(/\(\s*overflow-clip-margin\s*:[^()]*\)/gi, '(vane-unsupported-property: 1)');
        const inner = Array.from(rule.cssRules).map(r => r.cssText).join('\n');
        parent.deleteRule(i);
        if (CSS.supports(condition)) {
          parent.insertRule(`@media all { ${inner} }`, i);
          visit(parent.cssRules[i] as CSSGroupingRule);
        }
        continue;
      }
      if (rule instanceof CSSStyleRule && rule.style.getPropertyValue('overflow-clip-margin')) rule.style.removeProperty('overflow-clip-margin');
      if ('cssRules' in rule) visit(rule as CSSGroupingRule);
    }
  };
  for (const sheet of Array.from(document.styleSheets)) visit(sheet);
  return true;
}

/** In the page: turns off the clips of an element (`self`), of the boxes around it (`around`), of
 *  both (`all`), or turns them back on (`none`). A clip is an overflow clip, a clip path, paint containment
 *  and the clip of a `<details>` element's content (::details-content), which an Accordion clips
 *  while it animates its height. With no clip a mark is drawn whole, whatever box would cut it. */
type Unclip = 'self' | 'around' | 'all' | 'none';
function unclip([selector, mode]: [string, Unclip]) {
  const STYLE = 'marks-unclip-style';
  document.getElementById(STYLE)?.remove();
  for (const n of Array.from(document.querySelectorAll('[data-marks-unclip]'))) n.removeAttribute('data-marks-unclip');
  if (mode === 'none') return;
  const target = document.querySelector(selector);
  for (let n = target; n && n !== document.body; n = n.parentElement) {
    if (n !== target || mode !== 'around') n.setAttribute('data-marks-unclip', '');
    if (mode === 'self') break;
  }
  const style = document.createElement('style');
  style.id = STYLE;
  // two rules: an engine without ::details-content drops that rule alone
  style.textContent = '[data-marks-unclip] { overflow: visible !important; clip-path: none !important; contain: none !important; }\n'
    + '[data-marks-unclip]::details-content { overflow: visible !important; clip-path: none !important; contain: none !important; }';
  document.head.appendChild(style);
}

/** For each target, the pixels of the start of its first line and of the room above it that a clip
 *  hides: its own (a truncated or clamped box) or that of a box around it (the content of an open
 *  Accordion). The screenshot with the clips is compared with one without the target's own clip, one
 *  without the clips around it and one without any. The room above is half the font size, at least 8px; the ellipsis at the end of
 *  the line and the lines a clamp hides below are not compared. */
async function cutMarks(page: Page, names: string[]): Promise<string[]> {
  const cut: string[] = [];
  for (const name of names) {
    const selector = `[data-marks-target="${name}"]`;
    const target = page.locator(selector);
    await target.scrollIntoViewIfNeeded();
    const area = await target.evaluate((node) => {
      const r = node.getBoundingClientRect();
      const s = getComputedStyle(node);
      const lh = parseFloat(s.lineHeight) || r.height;
      const above = Math.max(8, Math.ceil(parseFloat(s.fontSize) / 2));
      const y = Math.max(0, r.top - above);
      return { x: Math.max(0, r.left), y, width: Math.max(1, r.width / 2), height: r.top - y + Math.min(r.height, lh) / 2 };
    });
    const shot = async (mode: Unclip) => {
      await page.evaluate(unclip, [selector, mode] as [string, Unclip]);
      const picture = await page.screenshot({ clip: area });
      await page.evaluate(unclip, [selector, 'none'] as [string, Unclip]);
      return picture;
    };
    const before = await page.screenshot({ clip: area });
    const own = await differingPixels(page, before, await shot('self'));
    const around = await differingPixels(page, before, await shot('around'));
    const all = await differingPixels(page, before, await shot('all'));
    const total = Math.max(own, around, all);
    if (total === 0) continue;
    // which clip cuts: the text's own takes back more on top of the boxes around it, and the reverse
    const byOwn = all > around || own > 0;
    const byAround = all > own || around > 0;
    const by = byOwn && byAround ? ' by its own clip and a box around it' : byAround ? ' by a box around it' : '';
    cut.push(`${name}: ${total} pixels of its marks are cut${by}`);
  }
  return cut;
}

// How far the marks reach depends on the font: the page draws the fixtures in the machine's
// `system-ui`, and a glyph a font lacks in another font. With CI's fonts Firefox cut 10 to 12 pixels
// of a PageTitle xl at 1280px, which drew whole with the fonts of a development machine. So the room
// above the first line is also checked in the installed family whose stacked capitals reach
// highest, among families an app may set its headings and text in (`--font-heading`,
// `--font-sans`), serif and sans, and those of CI's image (FreeSerif, FreeSans, Liberation).
const MARK_FONTS = [
  'FreeSerif', 'FreeSans', 'DejaVu Serif', 'DejaVu Sans', 'Noto Serif', 'Noto Sans', 'Liberation Serif',
  'Liberation Sans', 'Times New Roman', 'Georgia', 'Arial', 'Helvetica Neue', 'Segoe UI', 'Inter',
];

/** In the page: the installed families of those given, each with how far the stacked capitals of
 *  Vietnamese set in it (at 600, the weight of the headings) reach above the top of their line on
 *  the tightest line of the scale, 60px text on a 64px line (a PageTitle xl on a desktop), the
 *  highest first. The top of the glyphs is read from the pixels a canvas draws, so it is the
 *  glyphs' own whatever the font's metrics say; the top of the line from where the family puts its
 *  baseline in a 64px line. A family that is not installed draws in the fallback, which is not the
 *  same for two generic families, so it is left out. */
function marksHeights(families: string[]): { family: string; above: number }[] {
  const STACKED = 'ẨẪỔỖẤẦẬẾỀỂỄỆỐỒỘỚỜỞỠỢẮẰẲẴẶỨỪỬỮỰ';
  const ctx = document.createElement('canvas').getContext('2d')!;
  const width = (font: string) => { ctx.font = font; return ctx.measureText('mmmmmmmmmmlli WwQq@#').width; };
  const out: { family: string; above: number }[] = [];
  for (const family of families) {
    if (width(`40px "${family}", monospace`) !== width(`40px "${family}", serif`)) continue;
    const canvas = document.createElement('canvas');
    canvas.width = 2400;
    canvas.height = 200;
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    g.font = `600 60px "${family}"`;
    g.fillText(STACKED, 0, 150);
    const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
    let top = 150;
    find: for (let y = 0; y < 150; y++) {
      for (let x = 0; x < canvas.width; x++) if (data[(y * canvas.width + x) * 4 + 3] > 0) { top = y; break find; }
    }
    const line = document.createElement('div');
    line.style.cssText = `position: absolute; top: 0; left: 0; font: 600 60px/64px "${family}"; white-space: nowrap`;
    line.innerHTML = '<span style="display: inline-block; width: 0; height: 0"></span>Ẩ';
    document.body.appendChild(line);
    const baseline = line.firstElementChild!.getBoundingClientRect().bottom - line.getBoundingClientRect().top;
    line.remove();
    out.push({ family, above: Math.round((150 - top - baseline) * 10) / 10 });
  }
  return out.sort((a, b) => b.above - a.above);
}

/** In the page: draws every `[data-marks]` element, and what is in it, in the given family. */
function drawMarksIn(family: string) {
  const style = document.createElement('style');
  style.textContent = `[data-marks], [data-marks] * { font-family: "${family}" !important; }`;
  document.head.appendChild(style);
}

/** What a reader sees of the box of each `[data-marks-layout]` element (fixtures/phone-fixtures.tsx,
 *  the last panel of TruncatedMarksFixtures): its margins and paddings (top, right, bottom, left),
 *  where its text starts and, when it paints a background or a border, the box it paints. A top is
 *  read from the bottom of the element before it (from the top of its parent's content for the
 *  first), so an element that moves does not move the ones after it in the reading; a left from
 *  the start of the panel around them. `kind` is what the fixture sets: a margin class (16px), a
 *  padding class (8px) or a box it paints. */
type OwnBox = {
  kind: string;
  margin: number[];
  padding: number[];
  text: { top: number; left: number };
  painted: { top: number; height: number } | null;
};
function ownBoxes(): Record<string, OwnBox> {
  const out: Record<string, OwnBox> = {};
  const panel = document.querySelector('[data-testid="marks-own-box"]')!.getBoundingClientRect();
  const sides = ['top', 'right', 'bottom', 'left'];
  const shows = (color: string) => color !== 'transparent' && !/[,/]\s*0\)$/.test(color);
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-marks-layout]'))) {
    const s = getComputedStyle(el);
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
    });
    const range = document.createRange();
    range.selectNodeContents(walker.nextNode()!);
    const first = range.getClientRects()[0];
    const r = el.getBoundingClientRect();
    const parent = el.parentElement!;
    const ps = getComputedStyle(parent);
    const above = el.previousElementSibling
      ? el.previousElementSibling.getBoundingClientRect().bottom
      : parent.getBoundingClientRect().top + parseFloat(ps.borderTopWidth) + parseFloat(ps.paddingTop);
    const paints = shows(s.backgroundColor) || s.backgroundImage !== 'none'
      || sides.some(side => parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0
        && s.getPropertyValue(`border-${side}-style`) !== 'none' && shows(s.getPropertyValue(`border-${side}-color`)));
    out[el.getAttribute('data-marks')!] = {
      kind: el.getAttribute('data-marks-layout')!,
      margin: sides.map(side => parseFloat(s.getPropertyValue(`margin-${side}`))),
      padding: sides.map(side => parseFloat(s.getPropertyValue(`padding-${side}`))),
      text: { top: first.top - above, left: first.left - panel.left },
      painted: paints ? { top: r.top - above, height: r.height } : null,
    };
  }
  return out;
}

/** The differences a reader would see between two readings of `ownBoxes`, half a pixel apart or more. */
function boxChanges(before: Record<string, OwnBox>, after: Record<string, OwnBox>): string[] {
  const changes: string[] = [];
  const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  const all = (n: number[]) => n.map(px).join(' ');
  for (const [name, a] of Object.entries(before)) {
    const b = after[name];
    if (!b) { changes.push(`${name}: gone`); continue; }
    if (!a.margin.every((v, i) => near(v, b.margin[i]))) changes.push(`${name}: its margin ${all(a.margin)} becomes ${all(b.margin)}`);
    if (!a.padding.every((v, i) => near(v, b.padding[i]))) changes.push(`${name}: its padding ${all(a.padding)} becomes ${all(b.padding)}`);
    if (!near(a.text.top, b.text.top) || !near(a.text.left, b.text.left)) {
      changes.push(`${name}: its text moves ${px(b.text.top - a.text.top)} down and ${px(b.text.left - a.text.left)} across`);
    }
    if (a.painted && (!b.painted || !near(a.painted.top, b.painted.top) || !near(a.painted.height, b.painted.height))) {
      const box = (p: OwnBox['painted']) => (p ? `starts ${px(p.top)} below what is above it and is ${px(p.height)} tall` : 'paints nothing');
      changes.push(`${name}: the box it paints ${box(a.painted)}, and then ${box(b.painted)}`);
    }
  }
  return changes;
}

test.describe('marks above truncated and clamped text', () => {
  test.use({ sections: ['TruncatedMarksFixtures'] });

  const open = async (page: Page, testPage: string, width: number) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(testPage);
    await page.waitForSelector('[data-testid="truncated-marks-section"]');
    await page.evaluate(() => document.fonts.ready);
  };
  const targets = async (page: Page) => {
    const names = await page.evaluate(markTargets);
    expect(names.filter(n => n.includes(':'))).toEqual([]);
    // 30 headings on the page, 14 Titles in panels, 50 Texts in Alerts, 12 in the panel of what the
    // room must not change
    expect(names.length).toBeGreaterThanOrEqual(106);
    return names;
  };
  /** Draws the fixtures in the installed family whose stacked marks reach highest (MARK_FONTS). */
  const drawInTallestMarks = async (page: Page) => {
    const heights = await page.evaluate(marksHeights, MARK_FONTS);
    expect(heights.length, `none of ${MARK_FONTS.join(', ')} is installed`).toBeGreaterThan(0);
    const [tallest] = heights;
    test.info().annotations.push({
      type: 'marks font',
      description: heights.map(h => `${h.family}: ${h.above}px above a 64px line of 60px text`).join('; '),
    });
    await page.evaluate(drawMarksIn, tallest.family);
    await page.evaluate(() => document.fonts.ready);
    return tallest;
  };

  for (const { device, width } of MARK_WIDTHS) {
    test(`no pixel of the marks above the first line is cut, on a ${device} (${width}px)`, async ({ page, testPage }) => {
      test.slow();
      await open(page, testPage, width);
      expect(await cutMarks(page, await targets(page))).toEqual([]);
    });

    test(`no pixel of the marks above the first line is cut where the engine has no overflow-clip-margin, on a ${device} (${width}px)`, async ({ page, testPage }) => {
      test.slow();
      await open(page, testPage, width);
      // WebKit has no overflow-clip-margin: the test above reads that path there
      test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
      expect(await cutMarks(page, await targets(page))).toEqual([]);
    });

    // the same two checks in the font whose marks reach highest, so they do not pass or fail with
    // the fonts of the machine
    test(`no pixel of the marks above the first line is cut in the font whose marks reach highest, on a ${device} (${width}px)`, async ({ page, testPage }) => {
      test.slow();
      await open(page, testPage, width);
      const tallest = await drawInTallestMarks(page);
      expect(await cutMarks(page, await targets(page)), `drawn in ${tallest.family}`).toEqual([]);
    });

    test(`no pixel of the marks above the first line is cut in the font whose marks reach highest where the engine has no overflow-clip-margin, on a ${device} (${width}px)`, async ({ page, testPage }) => {
      test.slow();
      await open(page, testPage, width);
      test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
      const tallest = await drawInTallestMarks(page);
      expect(await cutMarks(page, await targets(page)), `drawn in ${tallest.family}`).toEqual([]);
    });

    // The room an engine without overflow-clip-margin takes above the first line must not move
    // anything a reader sees: a margin or padding class of the app's own keeps its value and the
    // text stays where it is, and a box the element paints (a filled Text's fill, a Blockquote's
    // start border) keeps its top and height. Each element is compared with itself on the path
    // with the property.
    test(`the room above the first line keeps the margin and padding classes, the text and the painted box where they are where the engine has no overflow-clip-margin, on a ${device} (${width}px)`, async ({ page, testPage }) => {
      await open(page, testPage, width);
      const own = await page.evaluate(ownBoxes);
      expect(Object.keys(own).length).toBe(12);
      // the fixtures do what they say on this page: the classes are in its stylesheet, the boxes paint
      const wrong = Object.entries(own).filter(([, b]) => (b.kind === 'margin' && Math.abs(b.margin[0] - 16) > 0.01)
        || (b.kind === 'padding' && Math.abs(b.padding[0] - 8) > 0.01) || (b.kind === 'paints' && !b.painted));
      expect(wrong.map(([name, b]) => `${name}: ${JSON.stringify(b)}`)).toEqual([]);
      test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so there is no other path to compare with');
      expect(boxChanges(own, await page.evaluate(ownBoxes))).toEqual([]);
    });
  }
});

// ── The ends of truncated and clamped text (fixtures/phone-fixtures.tsx, TruncatedEndsFixtures) ──
//
// A truncated line clips only across (`overflow: clip visible`). A clamp hides the lines below its
// last one with a clip path and takes layout containment on both paths; where the engine has no
// overflow-clip-margin (WebKit) it clips only across too. What a reader needs from each, in every
// engine and on both paths: a truncated line ends in an ellipsis and draws no text past its box; a
// clamp draws nothing below its box and ends its last line in an ellipsis; the lines a clamp hides
// add no room to scroll to a scroll box around it. The ellipsis is found by its ink, three dots no
// taller than those of an ellipsis the page draws in the same font, so the check holds in any font.

type InkRun = { left: number; right: number; top: number; bottom: number };

/** The runs of columns that hold ink in a picture, from left to right, each with the rows its ink
 *  reaches. The background is the color most pixels have; a pixel is ink when it is at least 40% as
 *  far from it as the pixel farthest from it. */
function inkRuns(png: Buffer): InkRun[] {
  const { width: w, height: h, data: d } = decodePng(png);
  const counts = new Map<number, number>();
  for (let i = 0; i < d.length; i += 4) {
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let bg = 0;
  let most = -1;
  for (const [key, n] of counts) if (n > most) { most = n; bg = key; }
  const [r0, g0, b0] = [(bg >> 16) & 255, (bg >> 8) & 255, bg & 255];
  const dist = (i: number) => Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0);
  let max = 0;
  for (let i = 0; i < d.length; i += 4) max = Math.max(max, dist(i));
  const runs: InkRun[] = [];
  if (max < 48) return runs;
  let run: InkRun | null = null;
  for (let x = 0; x < w; x++) {
    let top = -1;
    let bottom = -1;
    for (let y = 0; y < h; y++) {
      if (dist((y * w + x) * 4) >= max * 0.4) { if (top < 0) top = y; bottom = y; }
    }
    if (top < 0) { if (run) runs.push(run); run = null; continue; }
    if (!run) run = { left: x, right: x, top, bottom };
    else { run.right = x; run.top = Math.min(run.top, top); run.bottom = Math.max(run.bottom, bottom); }
  }
  if (run) runs.push(run);
  return runs;
}

/** In the page: draws "…" in the font of the element, black on white, at the top left of the
 *  screen, and returns the area that holds it. */
function drawReferenceEllipsis(el: Element) {
  const s = getComputedStyle(el);
  const span = document.createElement('span');
  span.id = 'ends-reference-ellipsis';
  span.textContent = '\u2026';
  span.style.cssText = 'position: fixed; left: 0; top: 0; z-index: 2147483647; display: inline-block; padding: 8px;'
    + ' background: #fff; color: #000; white-space: pre; text-transform: none;';
  for (const p of ['font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-variant', 'font-feature-settings',
    'font-variation-settings', 'font-kerning', 'letter-spacing', 'line-height']) {
    span.style.setProperty(p, s.getPropertyValue(p));
  }
  document.body.appendChild(span);
  const r = span.getBoundingClientRect();
  return { x: Math.floor(r.left), y: Math.floor(r.top), width: Math.ceil(r.width), height: Math.ceil(r.height) };
}

/** Why the ink of a line does not end in an ellipsis (`runs`, from a picture of the line), or null
 *  when it does: its last three runs are dots, each no wider and no taller than a dot of the
 *  reference ellipsis (`reference`, the page's "…" in the same font) by more than 2px, side by side
 *  on one row, within one and a half times the reference's width. */
function notAnEllipsis(runs: InkRun[], reference: InkRun[]): string | null {
  if (reference.length !== 3) return `the page draws "…" in this font as ${reference.length} marks, not three dots`;
  const size = (r: InkRun) => ({ width: r.right - r.left + 1, height: r.bottom - r.top + 1 });
  const dotWidth = Math.max(...reference.map(r => size(r).width));
  const dotHeight = Math.max(...reference.map(r => size(r).height));
  const span = reference[2].right - reference[0].left + 1;
  const dots: InkRun[] = [];
  for (let i = runs.length - 1; i >= 0 && dots.length < 3; i--) {
    if (size(runs[i]).width > dotWidth + 2 || size(runs[i]).height > dotHeight + 2) break;
    dots.unshift(runs[i]);
  }
  if (runs.length === 0) return 'it draws nothing';
  if (dots.length < 3) {
    const mark = runs[runs.length - 1 - dots.length];
    const before = mark ? ` after a mark ${size(mark).width}px wide and ${size(mark).height}px tall` : '';
    return `its ink ends in ${dots.length} dots${before} (a dot of the ellipsis is ${dotWidth}px by ${dotHeight}px)`;
  }
  const width = dots[2].right - dots[0].left + 1;
  if (width > span * 1.5 + 2) return `its last three dots are ${width}px across (the ellipsis is ${span}px)`;
  const middles = dots.map(r => (r.top + r.bottom) / 2);
  if (Math.max(...middles) - Math.min(...middles) > 2) return 'its last three dots are not on one row';
  return null;
}

test.describe('the ends of truncated and clamped text', () => {
  test.use({ sections: ['TruncatedEndsFixtures'] });

  const PATHS = [
    { name: '', strip: false },
    { name: ' where the engine has no overflow-clip-margin', strip: true },
  ] as const;

  const open = async (page: Page, testPage: string, strip: boolean) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(testPage);
    await page.waitForSelector('[data-testid="truncated-ends-section"]');
    await page.evaluate(() => document.fonts.ready);
    // WebKit has no overflow-clip-margin: the first test of each pair reads that path there
    if (strip) test.skip(!(await page.evaluate(withoutClipMargin)), 'this engine has no overflow-clip-margin, so the test above checks the same path');
  };

  /** Why the ink in the area of the element does not end in an ellipsis, or null when it does. */
  const ellipsisCheck = async (page: Page, el: Locator, area: { x: number; y: number; width: number; height: number }) => {
    const runs = inkRuns(await page.screenshot({ clip: area }));
    const reference = await page.screenshot({ clip: await el.evaluate(drawReferenceEllipsis) });
    await page.evaluate(() => document.getElementById('ends-reference-ellipsis')?.remove());
    return notAnEllipsis(runs, inkRuns(reference));
  };

  /** In the page: marks the element that holds the text of each element with the attribute (the
   *  element itself, or the label, list item text or segment run inside it), read from where its
   *  text is and not from how it clips, with `data-ends-target`, and returns their names. */
  const targetsOf = (attribute: string) => (page: Page) => page.evaluate((attr) => {
    const names: string[] = [];
    for (const root of Array.from(document.querySelectorAll(`[${attr}]`))) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
      });
      const boxes: Element[] = [];
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (t.parentElement && !boxes.includes(t.parentElement)) boxes.push(t.parentElement);
      }
      boxes.forEach((n, i) => {
        const name = `${root.getAttribute(attr)}${boxes.length > 1 ? `-${i + 1}` : ''}`;
        n.setAttribute('data-ends-target', name);
        names.push(name);
      });
    }
    return names;
  }, attribute);

  for (const { name: path, strip } of PATHS) {
    test(`a truncated line ends in an ellipsis and draws no text past its box${path}`, async ({ page, testPage }) => {
      await open(page, testPage, strip);
      const names = await targetsOf('data-ends')(page);
      // a Text, a Title, a NavLink label, a ListItem and three segments
      expect(names.length).toBe(7);
      const wrong: string[] = [];
      for (const name of names) {
        const el = page.locator(`[data-ends-target="${name}"]`);
        await el.scrollIntoViewIfNeeded();
        const { box, textRight } = await el.evaluate((node) => {
          const r = node.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(node);
          const right = Math.max(...Array.from(range.getClientRects()).map(x => x.right));
          return { box: { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, textRight: right };
        });
        // the fixture does what it says: the text is wider than its box
        if (textRight <= box.right + 1) { wrong.push(`${name}: its text fits, so it is not truncated`); continue; }
        // nothing of its text in the 12px past the inline end of its box
        const pastEnd = { x: Math.ceil(box.right), y: Math.floor(box.top), width: 12, height: Math.ceil(box.bottom) - Math.floor(box.top) };
        const past = await changedBy(page, el, pastEnd, { color: 'transparent' });
        if (past > 0) wrong.push(`${name}: ${past} pixels of its text are drawn past its box`);
        const area = { x: Math.floor(box.left), y: Math.floor(box.top), width: Math.floor(box.right) - Math.floor(box.left), height: Math.ceil(box.bottom) - Math.floor(box.top) };
        const why = await ellipsisCheck(page, el, area);
        if (why) wrong.push(`${name}: no ellipsis at the end: ${why}`);
      }
      expect(wrong).toEqual([]);
    });

    test(`a clamp draws nothing below its box and ends its last line in an ellipsis${path}`, async ({ page, testPage }) => {
      await open(page, testPage, strip);
      const names = await targetsOf('data-ends-clamp')(page);
      // a Text, a Title and a ListItem
      expect(names.length).toBe(3);
      const wrong: string[] = [];
      for (const name of names) {
        const el = page.locator(`[data-ends-target="${name}"]`);
        await el.scrollIntoViewIfNeeded();
        const { box, lines, lineHeight } = await el.evaluate((node) => {
          const r = node.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(node);
          // the lines of its text, hidden ones too, by the top of their boxes
          const found: { top: number; bottom: number }[] = [];
          for (const rect of Array.from(range.getClientRects())) {
            if (rect.width === 0) continue;
            const line = found.find(l => Math.abs(l.top - rect.top) < 2);
            if (line) line.bottom = Math.max(line.bottom, rect.bottom);
            else found.push({ top: rect.top, bottom: rect.bottom });
          }
          found.sort((a, b) => a.top - b.top);
          return {
            box: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
            lines: found,
            lineHeight: parseFloat(getComputedStyle(node).lineHeight) || 24,
          };
        });
        // the fixture does what it says: four lines and more, clamped to two
        if (lines.length < 4) { wrong.push(`${name}: its text takes ${lines.length} lines, not four or more`); continue; }
        if (lines[1].top >= box.bottom || lines[2].top < box.bottom - 2) { wrong.push(`${name}: it does not show two lines`); continue; }
        // nothing of its text in the two lines below its box
        const below = { x: Math.floor(box.left), y: Math.ceil(box.bottom), width: Math.floor(box.right) - Math.floor(box.left), height: Math.ceil(2 * lineHeight) };
        const past = await changedBy(page, el, below, { color: 'transparent' });
        if (past > 0) wrong.push(`${name}: ${past} pixels of the lines it hides are drawn below its box`);
        // its second line, the last it shows, ends in an ellipsis
        const top = Math.max(Math.floor(lines[1].top), Math.ceil(lines[0].bottom));
        const area = { x: Math.floor(box.left), y: top, width: Math.floor(box.right) - Math.floor(box.left), height: Math.min(Math.ceil(lines[1].bottom), Math.floor(box.bottom)) - top };
        const why = await ellipsisCheck(page, el, area);
        if (why) wrong.push(`${name}: its last line has no ellipsis at the end: ${why}`);
      }
      expect(wrong).toEqual([]);
    });

    test(`a clamp at the end of a scroll box adds no room to scroll${path}`, async ({ page, testPage }) => {
      await open(page, testPage, strip);
      const boxes = page.locator('[data-ends-scroll]');
      // a Col and a Card
      expect(await boxes.count()).toBe(2);
      const wrong: string[] = [];
      for (const box of await boxes.all()) {
        const name = await box.getAttribute('data-ends-scroll');
        // the box's room to scroll with the clamp's text, and with the words of its first two
        // lines only, which the clamp shows whole and hides nothing of
        const room = await box.evaluate((scroller) => {
          const clamp = scroller.querySelector('[data-ends-scroll-clamp]')!;
          const walker = document.createTreeWalker(clamp, NodeFilter.SHOW_TEXT, {
            acceptNode: n => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
          });
          const text = walker.nextNode() as Text;
          const full = text.data;
          const lines = () => {
            const range = document.createRange();
            range.selectNodeContents(text);
            const tops: number[] = [];
            for (const rect of Array.from(range.getClientRects())) {
              if (rect.width > 0 && !tops.some(t => Math.abs(t - rect.top) < 2)) tops.push(rect.top);
            }
            return tops.length;
          };
          const measure = () => ({ scroll: scroller.scrollHeight, client: scroller.clientHeight, height: clamp.getBoundingClientRect().height, lines: lines() });
          const clamped = measure();
          const words = full.split(' ');
          let lo = 1;
          let hi = words.length;
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            text.data = words.slice(0, mid).join(' ');
            if (lines() <= 2) lo = mid; else hi = mid - 1;
          }
          text.data = words.slice(0, lo).join(' ');
          const twoLines = measure();
          text.data = full;
          return { clamped, twoLines };
        });
        // the fixture does what it says: the clamp hides lines, and the box scrolls
        if (room.clamped.lines < 4) { wrong.push(`${name}: the clamp's text takes ${room.clamped.lines} lines, not four or more`); continue; }
        if (room.twoLines.lines !== 2 || Math.abs(room.twoLines.height - room.clamped.height) > 0.5) {
          wrong.push(`${name}: the clamp is ${room.clamped.height}px tall, and ${room.twoLines.height}px with ${room.twoLines.lines} lines of text`);
          continue;
        }
        if (room.twoLines.scroll <= room.twoLines.client) { wrong.push(`${name}: the box does not scroll`); continue; }
        if (Math.abs(room.clamped.scroll - room.twoLines.scroll) > 1) {
          wrong.push(`${name}: it scrolls ${room.clamped.scroll}px with the clamp's text and ${room.twoLines.scroll}px with the two lines it shows`);
        }
      }
      expect(wrong).toEqual([]);
    });
  }
});
