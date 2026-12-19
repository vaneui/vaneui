import { test, expect, type Locator, type Page } from './base';
import { findSpills } from './spills';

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

  test('truncated and clamped text keeps the marks stacked above its first line', async ({ page, testPage }) => {
    await open(page, testPage, 375);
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
      const changed = await changedBy(page, target, area, { overflow: 'visible' });
      if (changed > 0) cut.push(`${name}: ${changed} pixels of its marks are cut`);
    }
    expect(cut).toEqual([]);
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
