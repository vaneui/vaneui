import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['rtl-section', 'dark-portal-section'] });

// ── RTL: logical utilities flip under dir="rtl" ──────────────────────────────
//
// The theme layer emits LOGICAL direction utilities for start/end-intent
// styling — List indent `ps-(--pl)`, Blockquote accent `border-s-3` +
// `ps-(--pl)`, ListItem icon margin `me-(--gap)`, and the direction-aware
// `text-start` / `text-end` alignment props. In LTR these resolve identically
// to the old physical utilities (left/right), which the LTR control fixtures
// and the pre-existing LTR suites (new-components, no-global-reset) pin. Under
// `dir="rtl"` the computed styles must land on the mirrored physical side.
// `textLeft` / `textRight` keep PHYSICAL semantics by policy and must NOT flip.
//
// Fixtures: `rtl-section` in test-fixtures.tsx renders the same elements once
// as LTR controls and once inside a `dir="rtl"` wrapper.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid]');
});

/** Computed style property in px (local helper — only this spec reads paired sides) */
async function getPx(locator: Locator, property: string): Promise<number> {
  return parseFloat(await getStyle(locator, property));
}

/** Distance from the element's box edges to its rendered text content edges.
 *  getComputedStyle returns the keyword (`start`) for logical text-align, so
 *  visual alignment is asserted geometrically instead. (Local helper.) */
async function getTextOffsets(locator: Locator): Promise<{ fromLeft: number; fromRight: number }> {
  return locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return { fromLeft: text.left - box.left, fromRight: box.right - text.right };
  });
}

// Geometry tolerances: the hugged edge is sub-pixel; the far edge of a short
// line inside a full-width box is hundreds of px. Generous margins keep the
// assertions robust against font metric differences.
const HUG_PX = 5;
const FAR_PX = 20;

// ── List marker indent (ps-(--pl)) ───────────────────────────────────────────

test.describe('List indent under RTL', () => {
  test('marker indent lands on the right under RTL (padding-inline-start)', async ({ page }) => {
    const list = page.locator('[data-testid="rtl-list"]');
    expect(await getPx(list, 'padding-right')).toBeGreaterThan(0);
    expect(await getPx(list, 'padding-left')).toBe(0);
  });

  test('marker indent stays on the left in LTR (no regression)', async ({ page }) => {
    const list = page.locator('[data-testid="ltr-list"]');
    expect(await getPx(list, 'padding-left')).toBeGreaterThan(0);
    expect(await getPx(list, 'padding-right')).toBe(0);
  });
});

// ── Blockquote accent border + indent (border-s-3, ps-(--pl)) ────────────────

test.describe('Blockquote accent under RTL', () => {
  test('accent border flips to the right under RTL (border-inline-start)', async ({ page }) => {
    const el = page.locator('[data-testid="rtl-blockquote"]');
    expect(await getPx(el, 'border-right-width')).toBeGreaterThan(0);
    expect(await getStyle(el, 'border-right-style')).toBe('solid');
    expect(await getPx(el, 'border-left-width')).toBe(0);
  });

  test('indent padding flips to the right under RTL', async ({ page }) => {
    const el = page.locator('[data-testid="rtl-blockquote"]');
    expect(await getPx(el, 'padding-right')).toBeGreaterThan(0);
    expect(await getPx(el, 'padding-left')).toBe(0);
  });

  test('accent border and indent stay on the left in LTR (no regression)', async ({ page }) => {
    const el = page.locator('[data-testid="ltr-blockquote"]');
    expect(await getPx(el, 'border-left-width')).toBeGreaterThan(0);
    expect(await getPx(el, 'border-right-width')).toBe(0);
    expect(await getPx(el, 'padding-left')).toBeGreaterThan(0);
    expect(await getPx(el, 'padding-right')).toBe(0);
  });
});

// ── ListItem icon: gap on the inline end (me-(--gap)), pulled into the marker gutter on the inline start ──

test.describe('ListItem icon margin under RTL', () => {
  // The icon wrapper is an internal span rendered by ListItem (not reachable
  // via its own data-testid) — located as a class descendant of the testid'd
  // ListItem, same pattern as the shared getSvgWidth descendant query.
  test('icon-to-text gap flips to margin-left under RTL (margin-inline-end)', async ({ page }) => {
    const icon = page.locator('[data-testid="rtl-list-item-icon"] .vane-list-item-icon');
    expect(await getPx(icon, 'margin-left')).toBeGreaterThan(0);
    expect(await getPx(icon, 'margin-right')).toBeLessThan(0);
  });

  test('icon-to-text gap stays margin-right in LTR (no regression)', async ({ page }) => {
    const icon = page.locator('[data-testid="ltr-list-item-icon"] .vane-list-item-icon');
    expect(await getPx(icon, 'margin-right')).toBeGreaterThan(0);
    expect(await getPx(icon, 'margin-left')).toBeLessThan(0);
  });
});

// ── Text alignment: textStart / textEnd flip, textLeft stays physical ────────

test.describe('Text alignment under RTL', () => {
  test('textStart aligns text to the RIGHT edge under RTL', async ({ page }) => {
    const { fromLeft, fromRight } = await getTextOffsets(page.locator('[data-testid="rtl-text-start"]'));
    expect(fromRight).toBeLessThan(HUG_PX);
    expect(fromLeft).toBeGreaterThan(FAR_PX);
  });

  test('textEnd aligns text to the LEFT edge under RTL', async ({ page }) => {
    const { fromLeft, fromRight } = await getTextOffsets(page.locator('[data-testid="rtl-text-end"]'));
    expect(fromLeft).toBeLessThan(HUG_PX);
    expect(fromRight).toBeGreaterThan(FAR_PX);
  });

  test('textLeft stays physically LEFT under RTL (policy pin)', async ({ page }) => {
    const el = page.locator('[data-testid="rtl-text-left"]');
    // Physical keyword must survive untouched in computed style…
    expect(await getStyle(el, 'text-align')).toBe('left');
    // …and the text must visually hug the left edge despite dir="rtl".
    const { fromLeft, fromRight } = await getTextOffsets(el);
    expect(fromLeft).toBeLessThan(HUG_PX);
    expect(fromRight).toBeGreaterThan(FAR_PX);
  });

  test('textStart resolves as the logical start keyword under RTL', async ({ page }) => {
    // Chromium keeps the logical keyword in computed style ('start'); a future
    // engine resolving it physically would report 'right' — both are correct.
    const align = await getStyle(page.locator('[data-testid="rtl-text-start"]'), 'text-align');
    expect(['start', 'right']).toContain(align);
  });

  test('textStart/textEnd/textLeft behave physically-identical to left/right in LTR (no regression)', async ({ page }) => {
    const start = await getTextOffsets(page.locator('[data-testid="ltr-text-start"]'));
    expect(start.fromLeft).toBeLessThan(HUG_PX);
    expect(start.fromRight).toBeGreaterThan(FAR_PX);

    const end = await getTextOffsets(page.locator('[data-testid="ltr-text-end"]'));
    expect(end.fromRight).toBeLessThan(HUG_PX);
    expect(end.fromLeft).toBeGreaterThan(FAR_PX);

    const left = await getTextOffsets(page.locator('[data-testid="ltr-text-left"]'));
    expect(left.fromLeft).toBeLessThan(HUG_PX);
    expect(left.fromRight).toBeGreaterThan(FAR_PX);
    expect(await getStyle(page.locator('[data-testid="ltr-text-left"]'), 'text-align')).toBe('left');
  });
});

// ── Direction-driven variables: NavLink indicator, Switch thumb travel ───────
//
// Both flip through a custom property (--vane-inline-sign) set by the nearest dir attribute, so a
// dir="ltr" region inside an RTL page keeps the LTR indicator edge and thumb travel. Not :dir(rtl):
// a build for older browsers lowers it to a :lang() list (the `next` project checks that build).

test.describe('NavLink indicator and Switch thumb follow the element\'s own direction', () => {
  /** The inset rail of an active indicatorStart NavLink: +2px on the left edge, -2px on the right */
  async function railOffset(locator: Locator): Promise<number> {
    const shadow = await getStyle(locator, 'box-shadow');
    const match = shadow.match(/(-?\d+(?:\.\d+)?)px 0px 0px 0px inset/);
    expect(match, `no inset rail in "${shadow}"`).not.toBeNull();
    return parseFloat(match![1]);
  }

  /** Where the checked thumb sits in its track: -1 at the left end, +1 at the right end */
  async function thumbSide(page: Page, testid: string): Promise<number> {
    const input = page.locator(`[data-testid="${testid}"]`);
    const track = await input.boundingBox();
    const thumb = await page.locator(`[data-testid="${testid}"] + .vane-switch-thumb`).boundingBox();
    expect(track && thumb).toBeTruthy();
    // the thumb stays inside the track
    expect(thumb!.x).toBeGreaterThanOrEqual(track!.x - 0.5);
    expect(thumb!.x + thumb!.width).toBeLessThanOrEqual(track!.x + track!.width + 0.5);
    return Math.sign((thumb!.x + thumb!.width / 2) - (track!.x + track!.width / 2));
  }

  test('LTR: rail on the left, checked thumb at the right end', async ({ page }) => {
    expect(await railOffset(page.locator('[data-testid="dir-ltr-nav"]'))).toBeGreaterThan(0);
    expect(await thumbSide(page, 'dir-ltr-switch')).toBe(1);
  });

  test('RTL: rail on the right, checked thumb at the left end', async ({ page }) => {
    expect(await railOffset(page.locator('[data-testid="dir-rtl-nav"]'))).toBeLessThan(0);
    expect(await thumbSide(page, 'dir-rtl-switch')).toBe(-1);
  });

  test('a dir="ltr" region inside an RTL page stays LTR', async ({ page }) => {
    expect(await railOffset(page.locator('[data-testid="dir-island-nav"]'))).toBeGreaterThan(0);
    expect(await thumbSide(page, 'dir-island-switch')).toBe(1);
  });
});

// ── RTL sweep (fixtures/rtl-fixtures.tsx, RtlSweepFixtures) ──────────────────
//
// What a right-to-left reader needs from every component, not one case per bug: text starts at
// the right with no alignment prop, a chevron points along the reading direction, the submenu
// opens toward the inline end with the arrow key that points there, a component inside an island
// of the other direction follows its own region, and code reads as written inside Arabic text.
// The `next` project runs this spec on the stylesheet as a Next.js build lowers it.

/** Where an element's text sits in its box, or in the box of the element `container` selects
 *  among its ancestors (for a component as wide as its text, the column it sits in): the distance
 *  from each edge to the text (text nodes only, so a checkbox or an icon beside the text does not
 *  count). */
async function textSide(locator: Locator, container?: string): Promise<{ fromLeft: number; fromRight: number; width: number; align: string }> {
  return locator.evaluate((el, container) => {
    const range = document.createRange();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let left = Infinity;
    let right = -Infinity;
    // the side the lines of the text start on, which shows once the text wraps
    let align = '';
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.textContent?.trim()) continue;
      if (!align) {
        const style = getComputedStyle(t.parentElement!);
        const rtl = style.direction === 'rtl';
        align = style.textAlign === 'start' ? (rtl ? 'right' : 'left')
          : style.textAlign === 'end' ? (rtl ? 'left' : 'right') : style.textAlign;
      }
      range.selectNodeContents(t);
      for (const r of Array.from(range.getClientRects())) {
        if (r.width === 0) continue;
        left = Math.min(left, r.left);
        right = Math.max(right, r.right);
      }
    }
    const box = (container ? el.closest(container)! : el).getBoundingClientRect();
    return { fromLeft: left - box.left, fromRight: box.right - right, width: box.width, align };
  }, container);
}

/** What an element draws, row by row: for each row of its screenshot, the horizontal extent (as
 *  fractions of its width) of the pixels that differ from its most common color (the background),
 *  or null for a row with none. */
async function inkRows(page: Page, locator: Locator): Promise<({ left: number; right: number } | null)[]> {
  const png = await locator.screenshot();
  return page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const counts = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
      const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let bg = 0;
    let most = 0;
    for (const [key, n] of counts) if (n > most) { most = n; bg = key; }
    const [br, bgG, bb] = [bg >> 16, (bg >> 8) & 255, bg & 255];
    const rows: ({ left: number; right: number } | null)[] = [];
    for (let y = 0; y < height; y++) {
      let left = Infinity;
      let right = -Infinity;
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (Math.abs(data[i] - br) + Math.abs(data[i + 1] - bgG) + Math.abs(data[i + 2] - bb) > 96) {
          left = Math.min(left, x);
          right = Math.max(right, x + 1);
        }
      }
      rows.push(left === Infinity ? null : { left: left / width, right: right / width });
    }
    return rows;
  }, `data:image/png;base64,${png.toString('base64')}`);
}

/** The horizontal extent of everything an element draws, as fractions of its width. */
async function inkSpan(page: Page, locator: Locator): Promise<{ left: number; right: number }> {
  const rows = (await inkRows(page, locator)).filter(r => r !== null);
  expect(rows.length, 'the element draws nothing').toBeGreaterThan(0);
  return { left: Math.min(...rows.map(r => r!.left)), right: Math.max(...rows.map(r => r!.right)) };
}

/** Which way a chevron points: +1 right, -1 left. Its tip is the middle of its inked rows, and its
 *  open end the top and bottom ones. */
async function chevronPoints(page: Page, svg: Locator): Promise<number> {
  const rows = (await inkRows(page, svg)).map((r, y) => r && { y, x: (r.left + r.right) / 2 }).filter(r => r !== null);
  expect(rows.length, 'the chevron draws nothing').toBeGreaterThan(2);
  const top = rows[0]!.y;
  const bottom = rows[rows.length - 1]!.y;
  const middle = (top + bottom) / 2;
  const mean = (list: typeof rows) => list.reduce((sum, r) => sum + r!.x, 0) / list.length;
  const tip = mean(rows.filter(r => Math.abs(r!.y - middle) <= 1));
  const ends = mean(rows.filter(r => r!.y <= top + 1 || r!.y >= bottom - 1));
  expect(Math.abs(tip - ends), `tip at ${tip}, open end at ${ends}`).toBeGreaterThan(0.05);
  return Math.sign(tip - ends);
}

/** The characters of an element's text in the order they appear from left to right. */
async function readLeftToRight(locator: Locator): Promise<string> {
  return locator.evaluate((el) => {
    const range = document.createRange();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const chars: { c: string; x: number }[] = [];
    for (let t = walker.nextNode() as Text | null; t; t = walker.nextNode() as Text | null) {
      for (let i = 0; i < t.data.length; i++) {
        range.setStart(t, i);
        range.setEnd(t, i + 1);
        const r = range.getBoundingClientRect();
        chars.push({ c: t.data[i], x: r.left + r.width / 2 });
      }
    }
    return chars.sort((a, b) => a.x - b.x).map(c => c.c).join('');
  });
}

/** Where the checked thumb sits in its track: -1 at the left end, +1 at the right end. */
async function switchThumbSide(page: Page, testid: string): Promise<number> {
  const track = await page.locator(`[data-testid="${testid}"]`).boundingBox();
  const thumb = await page.locator(`[data-testid="${testid}"] + .vane-switch-thumb`).boundingBox();
  expect(track && thumb).toBeTruthy();
  expect(thumb!.x, 'the thumb leaves its track').toBeGreaterThanOrEqual(track!.x - 0.5);
  expect(thumb!.x + thumb!.width, 'the thumb leaves its track').toBeLessThanOrEqual(track!.x + track!.width + 0.5);
  return Math.sign((thumb!.x + thumb!.width / 2) - (track!.x + track!.width / 2));
}

/** The part of a Progress fill that shows inside its track, in px from the track's left edge. */
async function visibleFill(locator: Locator): Promise<{ from: number; to: number; width: number }> {
  return locator.evaluate((track) => {
    const fill = track.querySelector('.vane-progress-fill')!.getBoundingClientRect();
    const box = track.getBoundingClientRect();
    return { from: Math.max(fill.left, box.left) - box.left, to: Math.min(fill.right, box.right) - box.left, width: box.width };
  });
}

test.describe('RTL sweep', () => {
  // the sweep's own section only: the always-open dialog of dark-portal-section covers the page
  test.use({ sections: ['RtlSweepFixtures'] });

  test.describe('default alignment of every text-bearing component', () => {
    // [testid suffix, the part holding the text, the box it sits in when the part is as wide as its text]
    const ALIGNED: [string, string, string?][] = [
      ['text', ''], ['title', ''], ['section-title', ''], ['page-title', ''], ['blockquote', ''],
      ['list-item', ''], ['caption', ''], ['th', ''], ['td', ''], ['nav-link', ''],
      ['menu-label', ''], ['menu-item', ''], ['field', ' .vane-field-description', '.vane-field'],
      ['field', ' .vane-field-error', '.vane-field'], ['field', ' label', '.vane-field'], ['alert', ''],
      ['card-text', ''], ['accordion-item', ' .vane-accordion-summary'], ['label', ''],
    ];

    for (const dir of ['rtl', 'ltr'] as const) {
      for (const [name, inner, container] of ALIGNED) {
        test(`${dir}: ${name}${inner} starts at the ${dir === 'rtl' ? 'right' : 'left'}`, async ({ page }) => {
          const el = page.locator(`[data-testid="align-${dir}-${name}"]${inner}`).first();
          const { fromLeft, fromRight, width, align } = await textSide(el, container);
          // its lines start at the reading start, so a label that wraps does not hug the far edge
          expect(align).toBe(dir === 'rtl' ? 'right' : 'left');
          // and the text sits there in its box
          const [start, end] = dir === 'rtl' ? [fromRight, fromLeft] : [fromLeft, fromRight];
          expect(start, `text ${fromLeft}px from the left, ${fromRight}px from the right`).toBeLessThan(width * 0.25);
          expect(end).toBeGreaterThan(width * 0.5);
        });
      }

      test(`${dir}: a Select's value and an input's text start at the reading start`, async ({ page }) => {
        for (const testid of [`align-${dir}-select`]) {
          const align = await getStyle(page.locator(`[data-testid="${testid}"]`), 'text-align');
          expect(dir === 'rtl' ? ['start', 'right'] : ['start', 'left']).toContain(align);
        }
        const input = page.locator(`[data-testid="align-${dir}-field"] input`);
        expect(dir === 'rtl' ? ['start', 'right'] : ['start', 'left']).toContain(await getStyle(input, 'text-align'));
      });
    }
  });

  test.describe('chevrons and end-side controls follow the reading direction', () => {
    for (const dir of ['rtl', 'ltr'] as const) {
      test(`${dir}: the Breadcrumb trail runs ${dir === 'rtl' ? 'right to left' : 'left to right'} and its chevron points to the current page`, async ({ page }) => {
        const first = await page.locator(`[data-testid="align-${dir}-crumb-first"]`).boundingBox();
        const current = await page.locator(`[data-testid="align-${dir}-crumb-current"]`).boundingBox();
        const towardCurrent = Math.sign(current!.x - first!.x);
        expect(towardCurrent).toBe(dir === 'rtl' ? -1 : 1);
        const chevron = page.locator(`[data-testid="align-${dir}-breadcrumb"] .vane-breadcrumb-separator svg`).first();
        expect(await chevronPoints(page, chevron)).toBe(towardCurrent);
      });

      test(`${dir}: the Select chevron and the Accordion chevron sit at the inline end`, async ({ page }) => {
        const endSign = dir === 'rtl' ? -1 : 1;
        for (const [box, part] of [
          [`[data-testid="align-${dir}-select"]`, `[data-testid="align-${dir}-select"] ~ *`],
          [`[data-testid="align-${dir}-accordion-item"] .vane-accordion-summary`, `[data-testid="align-${dir}-accordion-item"] .vane-accordion-chevron`],
        ]) {
          const b = await page.locator(box).boundingBox();
          const p = await page.locator(part).first().boundingBox();
          expect(Math.sign((p!.x + p!.width / 2) - (b!.x + b!.width / 2)), part).toBe(endSign);
        }
      });
    }
  });

  test.describe('components follow their own region inside an island of the other direction', () => {
    const REGIONS = [
      { region: 'ar-rtl', rtl: true, what: 'an Arabic page' },
      { region: 'ar-ltr-island', rtl: false, what: 'a dir="ltr" island of an Arabic page' },
      { region: 'en-rtl', rtl: true, what: 'a dir="rtl" region of an English page' },
      { region: 'ks-rtl', rtl: true, what: 'a dir="rtl" region in a language a build may not list as RTL' },
      { region: 'ltr', rtl: false, what: 'an LTR page' },
    ];
    for (const { region, rtl, what } of REGIONS) {
      test(`${what}: Switch thumb, NavLink rail and bar, Progress fill and Breadcrumb chevron`, async ({ page }) => {
        const id = (name: string) => page.locator(`[data-testid="island-${region}-${name}"]`);
        const start = rtl ? 1 : -1; // the side of the inline start: +1 right, -1 left

        expect(await switchThumbSide(page, `island-${region}-switch`), 'a checked thumb sits at the inline end').toBe(-start);

        for (const indicator of ['rail', 'bar']) {
          const link = id(indicator);
          await link.evaluate((el) => {
            for (const node of [el, ...Array.from(el.querySelectorAll('*'))]) (node as HTMLElement).style.setProperty('color', 'transparent', 'important');
          });
          const ink = await inkSpan(page, link);
          // the mark is the only ink left: within the first fifth of the link from its start edge
          if (rtl) expect(ink.left, `${indicator} at ${ink.left}..${ink.right}`).toBeGreaterThan(0.8);
          else expect(ink.right, `${indicator} at ${ink.left}..${ink.right}`).toBeLessThan(0.2);
        }

        // value 30: the visible fill is 30% of the track, from the inline start
        const fill = await visibleFill(id('progress'));
        expect(Math.abs((fill.to - fill.from) - fill.width * 0.3), `fill ${fill.from}..${fill.to} of ${fill.width}`).toBeLessThan(2);
        if (rtl) expect(fill.width - fill.to, `fill ${fill.from}..${fill.to} of ${fill.width}`).toBeLessThan(2);
        else expect(fill.from, `fill ${fill.from}..${fill.to} of ${fill.width}`).toBeLessThan(2);

        const chevron = id('breadcrumb').locator('.vane-breadcrumb-separator svg').first();
        expect(await chevronPoints(page, chevron), 'the chevron points to the inline end').toBe(-start);
      });
    }
  });

  test.describe('a submenu opens toward the inline end', () => {
    for (const variant of ['portal', 'inplace'] as const) {
      test(`${variant}: ArrowLeft opens it on the left of its item, ArrowRight closes it`, async ({ page }) => {
        const id = (name: string) => page.locator(`[data-testid="rtl-sm-${variant}-${name}"]`);
        await id('root').focus();
        await page.keyboard.press('ArrowDown');
        await expect(id('first')).toBeFocused();
        await page.keyboard.press('ArrowDown');
        await expect(id('trigger')).toBeFocused();

        // the arrow that points back to the start side opens nothing
        await page.keyboard.press('ArrowRight');
        await expect(id('doc')).toBeHidden();

        await page.keyboard.press('ArrowLeft');
        await expect(id('doc')).toBeFocused();
        const item = await id('trigger').boundingBox();
        const sub = await id('doc').boundingBox();
        expect(sub!.x + sub!.width, 'the submenu opens over the start side').toBeLessThanOrEqual(item!.x + 4);

        await page.keyboard.press('ArrowRight');
        await expect(id('doc')).toBeHidden();
        await expect(id('trigger')).toBeFocused();
      });
    }
  });

  test.describe('code and keys inside right-to-left text', () => {
    for (const [testid, text] of [
      ['rtl-code-call', 'useTheme()'],
      ['rtl-code-var', '--fs-unit'],
      ['rtl-code-pkg', '@vaneui/ui'],
      ['rtl-kbd', 'Ctrl+/'],
    ]) {
      test(`${text} reads as written`, async ({ page }) => {
        expect(await readLeftToRight(page.locator(`[data-testid="${testid}"]`))).toBe(text);
      });
    }
  });
});
