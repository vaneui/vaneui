import { test, expect } from './base';
import {
  CAPTION_OWN_APPEARANCES, CAPTION_OWN_TABLES, CAPTION_SURFACES, CAPTION_TABLE_APPEARANCES, CAPTION_VARIANTS,
  MARK_APPEARANCES, MARK_FILLS, MARK_SCHEMES, MARK_VARIANTS,
} from './fixtures/mark-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['CaptionSurfaceFixtures'] });

// The caption is outside the table's box, so a filled Table's takes the color a Text around it has.

const SURFACES = MARK_SCHEMES.flatMap(scheme => [
  `${scheme}-page`, `${scheme}-card`, ...MARK_FILLS.map(f => `${scheme}-fill-${f}`), `${scheme}-refill-warning`, `${scheme}-refill-accent`,
]);
const MIN = 4.5;

type Read = { color: string; background: string; ratio: number };

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  // the last surface of whichever section the test draws
  await page.waitForSelector('[data-testid="caption-surface-dark-refill-accent"], [data-testid="fcap-surface-dark-refill-accent"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
});

/** The backgrounds are its ancestors' but the table's own, since the caption is outside that box. */
async function readCaptions(page: import('@playwright/test').Page): Promise<Record<string, Read>> {
  return page.evaluate(() => {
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
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const out: Record<string, { color: string; background: string; ratio: number }> = {};
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="caption-"]:not([data-testid^="caption-surface-"]):not(table)'))) {
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) if (n.tagName !== 'TABLE') chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const s = getComputedStyle(el);
      const color = over(toRgba(s.color), ground);
      out[el.dataset.testid!] = {
        color: color.slice(0, 3).map(Math.round).join(','),
        background: s.backgroundColor,
        ratio: Math.round(contrast(color, ground) * 100) / 100,
      };
    }
    return out;
  });
}

test('a filled Table\'s caption takes the text color of the surface it sits on, in every appearance', async ({ page }) => {
  const read = await readCaptions(page);
  const problems: string[] = [];
  for (const surface of SURFACES) {
    const text = read[`caption-${surface}-text-_`];
    expect(text, `the Text on ${surface}`).toBeDefined();
    for (const appearance of MARK_APPEARANCES) {
      const id = `caption-${surface}-filled-${appearance}`;
      const caption = read[id];
      if (!caption) { problems.push(`${id}: not drawn`); continue; }
      if (caption.color !== text.color) problems.push(`${id}: ${caption.color} (${caption.ratio}:1), a Text there is ${text.color} (${text.ratio}:1)`);
      if (toAlpha(caption.background) !== 0) problems.push(`${id}: paints ${caption.background}`);
    }
  }
  expect(problems).toEqual([]);
});

test('the caption of an outline or ghost Table is secondary text, whatever the appearance of the Table', async ({ page }) => {
  const read = await readCaptions(page);
  const problems: string[] = [];
  for (const surface of SURFACES) {
    const text = read[`caption-${surface}-text-secondary`];
    expect(text, `the secondary Text on ${surface}`).toBeDefined();
    for (const variant of CAPTION_OWN_TABLES) {
      for (const appearance of MARK_APPEARANCES) {
        const id = `caption-${surface}-${variant}-${appearance}`;
        const caption = read[id];
        if (!caption) { problems.push(`${id}: not drawn`); continue; }
        if (caption.color !== text.color) problems.push(`${id}: ${caption.color}, a secondary Text there is ${text.color}`);
        if (toAlpha(caption.background) !== 0) problems.push(`${id}: paints ${caption.background}`);
      }
    }
  }
  expect(problems).toEqual([]);
});

test('a caption with an appearance of its own has the color of a Text of that appearance on the same surface', async ({ page }) => {
  const read = await readCaptions(page);
  const problems: string[] = [];
  for (const surface of SURFACES) {
    for (const variant of CAPTION_OWN_TABLES) {
      for (const own of MARK_FILLS) {
        const id = `caption-${surface}-own-${variant}-${own}`;
        const caption = read[id];
        const text = read[`caption-${surface}-text-${own}`];
        if (!caption || !text) { problems.push(`${id}: not drawn`); continue; }
        if (caption.color !== text.color) problems.push(`${id}: ${caption.color}, a ${own} Text there is ${text.color}`);
      }
    }
  }
  expect(problems).toEqual([]);
});

test('every caption reads 4.5:1 on the surface it sits on', async ({ page }) => {
  const read = await readCaptions(page);
  const low = SURFACES.flatMap(surface => [
    ...MARK_VARIANTS.flatMap(variant => MARK_APPEARANCES.map(a => `caption-${surface}-${variant}-${a}`)),
    ...CAPTION_OWN_TABLES.flatMap(variant => MARK_FILLS.map(own => `caption-${surface}-own-${variant}-${own}`)),
  ])
    .filter(id => !read[id] || read[id].ratio < MIN)
    .map(id => `${id}: ${read[id]?.ratio ?? 'not drawn'}`);
  expect(low).toEqual([]);
});

function toAlpha(color: string) {
  if (color === 'transparent') return 0;
  const m = color.match(/\/\s*([\d.]+%?)\s*\)$/) ?? color.match(/^rgba\((?:[^,]+,){3}\s*([\d.]+)\s*\)$/);
  if (!m) return 1;
  return m[1].endsWith('%') ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
}

// A caption is drawn outside the table's box, so it and what sits in it take no color from the table's fill.

const FCAP_SURFACES = MARK_SCHEMES.flatMap(scheme => CAPTION_SURFACES.map(surface => `${scheme}-${surface}`));
const MIN_RING = 3;
/** What sits in a caption, by the suffix of its test id. */
const CONTENT = ['link', 'link-danger', 'text-danger', 'button'] as const;

type Paint = { ink: number[]; ground: number[]; ratio: number; background: number };

/** By test id: text color (`ring`: outline color) and what is under it, without a table's background, as rgb bytes. */
async function readPaint(page: import('@playwright/test').Page, selector: string, ring = false): Promise<Record<string, Paint>> {
  return page.evaluate(({ selector, ring }) => {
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
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    const out: Record<string, { ink: number[]; ground: number[]; ratio: number; background: number }> = {};
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      const chain: Element[] = [];
      // an outline is drawn around the element, on what is under it; its text on its own background
      for (let n: Element | null = ring ? el.parentElement : el; n; n = n.parentElement) if (n.tagName !== 'TABLE') chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const style = getComputedStyle(el);
      const ink = over(toRgba(ring ? (style.outlineStyle === 'none' ? 'transparent' : style.outlineColor) : style.color), ground);
      out[el.dataset.testid!] = {
        ink: ink.slice(0, 3).map(Math.round),
        ground: ground.slice(0, 3).map(Math.round),
        ratio: contrast(ink, ground),
        background: toRgba(style.backgroundColor)[3],
      };
    }
    return out;
  }, { selector, ring });
}

const near = (a: number[], b: number[], tolerance = 2) => a.every((channel, i) => Math.abs(channel - b[i]) <= tolerance);
const rgb = (c: number[]) => `rgb(${c.join(', ')})`;

test.describe('the caption of a filled Table', () => {
  test.use({ sections: ['FilledTableCaptionFixtures'] });

  test('a filled Table\'s caption has the text color of a Text beside the Table in every variant and appearance of its own, paints nothing and reads 4.5:1', async ({ page }) => {
    const read = await readPaint(page, '[data-testid^="fcap-"]:not([data-testid^="fcap-surface-"])');
    const problems: string[] = [];
    let count = 0;
    for (const surface of FCAP_SURFACES) {
      const text = read[`fcap-${surface}-text`];
      expect(text, `the Text on ${surface}`).toBeDefined();
      for (const table of CAPTION_TABLE_APPEARANCES) {
        for (const variant of CAPTION_VARIANTS) {
          for (const own of CAPTION_OWN_APPEARANCES) {
            const id = `fcap-${surface}-cap-${table}-${variant}-${own}`;
            const caption = read[id];
            if (!caption) { problems.push(`${id}: not drawn`); continue; }
            count++;
            if (!near(caption.ink, text.ink)) problems.push(`${id}: ${rgb(caption.ink)} at ${caption.ratio}:1, a Text beside the Table ${rgb(text.ink)} at ${text.ratio}:1`);
            if (caption.background !== 0) problems.push(`${id}: paints a background of its own`);
            if (caption.ratio < MIN) problems.push(`${id}: ${caption.ratio}:1 on ${rgb(caption.ground)}`);
          }
        }
      }
    }
    // 2 schemes x 12 surfaces x 5 Tables x 4 variants x 2 appearances of its own
    expect(count).toBe(2 * 12 * 5 * 4 * 2);
    expect(problems).toEqual([]);
  });

  test('a Link, a Text with an appearance and a ghost Button in the caption of a filled Table have the colors they have beside the Table, and read 4.5:1 where those do', async ({ page }) => {
    const read = await readPaint(page, '[data-testid^="fcap-"]:not([data-testid^="fcap-surface-"])');
    const problems: string[] = [];
    let count = 0;
    for (const surface of FCAP_SURFACES) {
      for (const part of CONTENT) {
        const beside = read[`fcap-${surface}-beside-${part}`];
        expect(beside, `the ${part} beside the Tables on ${surface}`).toBeDefined();
        for (const table of CAPTION_TABLE_APPEARANCES) {
          const id = `fcap-${surface}-in-${table}-${part}`;
          const inside = read[id];
          if (!inside) { problems.push(`${id}: not drawn`); continue; }
          count++;
          if (!near(inside.ink, beside.ink)) problems.push(`${id}: ${rgb(inside.ink)} at ${inside.ratio}:1, beside the Table ${rgb(beside.ink)} at ${beside.ratio}:1`);
          if (beside.ratio >= MIN && inside.ratio < MIN) problems.push(`${id}: ${inside.ratio}:1 on ${rgb(inside.ground)}`);
        }
      }
    }
    // 2 schemes x 12 surfaces x 4 parts x 5 Tables
    expect(count).toBe(2 * 12 * 4 * 5);
    expect(problems).toEqual([]);
  });

  test('a ghost Button in the caption of a filled Table paints the hover and pressed steps it paints beside the Table, and its text reads 4.5:1 on them', async ({ page }) => {
    // the hover and pressed states, forced on every ghost Button of the section at once
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-testid^="fcap-"][data-testid$="-button"]' });
    // 2 schemes x 12 surfaces x (beside + 5 Tables)
    expect(nodeIds).toHaveLength(2 * 12 * 6);
    const problems: string[] = [];
    for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
      const read = await readPaint(page, '[data-testid^="fcap-"][data-testid$="-button"]');
      for (const surface of FCAP_SURFACES) {
        const beside = read[`fcap-${surface}-beside-button`];
        for (const table of CAPTION_TABLE_APPEARANCES) {
          const id = `fcap-${surface}-in-${table}-button`;
          const inside = read[id];
          if (!inside || !beside) { problems.push(`${id}: not drawn`); continue; }
          if (!near(inside.ground, beside.ground) || !near(inside.ink, beside.ink)) {
            problems.push(`${id} ${state}: ${rgb(inside.ink)} on ${rgb(inside.ground)} (${inside.ratio}:1), beside the Table ${rgb(beside.ink)} on ${rgb(beside.ground)} (${beside.ratio}:1)`);
          }
          if (inside.ratio < MIN) problems.push(`${id} ${state}: ${inside.ratio}:1`);
        }
      }
    }
    await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
    await cdp.detach();
    expect(problems).toEqual([]);
  });

  test('a Link and a ghost Button in the caption of a filled Table draw the focus ring they draw beside the Table, at 3:1 on what is under it', async ({ page }) => {
    // a key press first, so that focus from script shows the ring (:focus-visible) as Tab would
    await page.keyboard.press('Shift');
    const ids: string[] = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="fcap-"]:is([data-testid$="-link"], [data-testid$="-button"])')).map(el => el.dataset.testid!));
    // 2 schemes x 12 surfaces x (beside + 5 Tables) x (a Link + a Button)
    expect(ids).toHaveLength(2 * 12 * 6 * 2);
    const rings: Record<string, Paint> = {};
    const unfocused: string[] = [];
    for (const id of ids) {
      const visible = await page.evaluate((id) => {
        const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
        el.focus();
        return document.activeElement === el && el.matches(':focus-visible');
      }, id);
      if (!visible) { unfocused.push(id); continue; }
      Object.assign(rings, await readPaint(page, `[data-testid="${id}"]`, true));
    }
    expect(unfocused, 'controls that took no visible keyboard focus').toEqual([]);
    const problems: string[] = [];
    for (const surface of FCAP_SURFACES) {
      for (const part of ['link', 'button'] as const) {
        const beside = rings[`fcap-${surface}-beside-${part}`];
        for (const table of CAPTION_TABLE_APPEARANCES) {
          const id = `fcap-${surface}-in-${table}-${part}`;
          const inside = rings[id];
          if (!inside || !beside) { problems.push(`${id}: no ring read`); continue; }
          if (!near(inside.ink, beside.ink)) problems.push(`${id}: ring ${rgb(inside.ink)} at ${inside.ratio}:1, beside the Table ${rgb(beside.ink)} at ${beside.ratio}:1`);
          if (inside.ratio < MIN_RING) problems.push(`${id}: ring ${inside.ratio}:1 on ${rgb(inside.ground)}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
