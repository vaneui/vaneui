import { test, expect } from './base';
import { CONTENT_APPEARANCES, CONTENT_SURFACES, FIELD_PARTS, ITEM_CONTENT, ITEM_DOTS, ITEM_PROGRESS, ITEM_PROGRESS_VARIANTS, ITEM_STATES, PART_CONTENT } from './fixtures/filled-typography-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['FilledTypographyFixtures'] });

// `filled` on a typography component (`<Text primary filled>`, `<Title danger filled>`) gave it the
// text color of a fill of that appearance and no fill under it: white or near-white text on the
// light page (1.0 to 1.14:1) and dark text on the dark page (1.0 to 1.32:1). Body text and labels
// reach 4.5:1 in every appearance and variant, so, in the light and the dark scheme, on the page and
// on a Card (fixtures/filled-typography-fixtures.tsx):
// - a filled Text, Title, SectionTitle, PageTitle or Blockquote paints its appearance's fill as its
//   own background (the fill a filled Card of that appearance paints), and its text reads on it;
// - a filled Label, List or MenuLabel, which keep no surface, take the text color an outline one of
//   their appearance has in the same place (its appearance's text off a fill, the fill's text on
//   one; "filled parts in nested fills" below compares the two), and they and a filled ListItem
//   read on what they sit on;
// - typography that only takes its colors from a filled Card around it (no `filled` of its own,
//   straight in the Card and one Col deeper) still paints nothing and takes the Card's text color.

const SCHEMES = ['light', 'dark'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const MIN_TEXT = 4.5;

type Reading = {
  id: string;
  kind: string;
  /** the element's own background over what is under it, as rgb bytes, or null when it paints none */
  own: number[] | null;
  /** the lowest contrast of its text against what is drawn under it */
  text: number;
  /** its text color, as rgb bytes */
  ink: number[];
};

async function read(page: import('@playwright/test').Page, selector: string, attribute: string) {
  return page.evaluate(({ selector, attribute }) => {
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
    const over = (top: Rgba, under: Rgba): Rgba => [
      top[0] * top[3] + under[0] * (1 - top[3]),
      top[1] * top[3] + under[1] * (1 - top[3]),
      top[2] * top[3] + under[2] * (1 - top[3]),
      1,
    ];
    const luminance = (color: Rgba) => {
      const [r, g, b] = color.slice(0, 3).map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
    };
    /** what is painted under an element: the backgrounds of it and its ancestors, over white */
    const ground = (el: Element | null): Rgba => {
      const layers: Rgba[] = [];
      for (let node = el; node; node = node.parentElement) layers.push(toRgba(getComputedStyle(node).backgroundColor));
      return layers.reverse().reduce<Rgba>((under, top) => over(top, under), [255, 255, 255, 1]);
    };
    document.getAnimations().forEach((a) => a.finish());
    return Array.from(document.querySelectorAll<HTMLElement>(selector)).map((holder) => {
      const el = holder.firstElementChild as HTMLElement;
      const style = getComputedStyle(el);
      const bg = toRgba(style.backgroundColor);
      const own = bg[3] > 0 ? ground(el).slice(0, 3) : null;
      let text = Infinity;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const parent = t.parentElement;
        if (!t.textContent?.trim() || !parent || parent.getClientRects().length === 0) continue;
        text = Math.min(text, contrast(over(toRgba(getComputedStyle(parent).color), ground(parent)), ground(parent)));
      }
      return {
        id: holder.getAttribute(attribute)!,
        kind: holder.dataset.filledKind ?? 'inherit',
        own,
        text: text === Infinity ? 0 : text,
        ink: over(toRgba(style.color), ground(el)).slice(0, 3),
      };
    });
  }, { selector, attribute }) as Promise<Reading[]>;
}

const near = (a: number[], b: number[], tolerance = 3) => a.every((channel, i) => Math.abs(channel - b[i]) <= tolerance);

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  // the last surface of whichever section the test draws
  await page.waitForSelector('[data-testid="filled-type-surface-dark-card"], [data-testid="filled-part-dark-fill-info"], [data-testid="painted-list-dark-fill-info"], [data-testid="nested-part-dark-info.deep"], [data-testid="part-link-dark-fill-warning"], [data-testid="beside-dark-fill-info"], [data-testid="in-part-dark-painted"], [data-testid="field-msg-dark-fill-primary"], [data-testid="item-dot-dark-fill-primary"], [data-testid="item-progress-dark-fill-primary"]');
});

for (const scheme of SCHEMES) {
  test(`filled typography paints its own fill and reads on it, on the page and a Card (${scheme})`, async ({ page }) => {
    const readings = await read(page, `[data-filled-type^="${scheme}-"]`, 'data-filled-type');
    // the fill of each appearance: what a filled Card of it paints (opaque)
    const cardFills = await page.evaluate((scheme) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const out: Record<string, number[]> = {};
      for (const card of Array.from(document.querySelectorAll<HTMLElement>(`[data-testid^="filled-type-ref-${scheme}-"]`))) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = getComputedStyle(card).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        out[card.dataset.testid!.replace(`filled-type-ref-${scheme}-`, '')] = Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
      }
      return out;
    }, scheme);
    expect(Object.keys(cardFills)).toHaveLength(APPEARANCES.length);
    // 2 surfaces x 8 appearances x (5 painted + 4 readable)
    expect(readings).toHaveLength(2 * 8 * 9);

    const problems = readings.flatMap((r) => {
      const appearance = r.id.split('-').pop()!;
      const out: string[] = [];
      if (r.kind === 'painted') {
        if (!r.own) out.push(`${r.id}: paints no fill of its own`);
        else if (!near(r.own, cardFills[appearance])) out.push(`${r.id}: paints rgb(${r.own.join(', ')}), the ${appearance} fill is rgb(${cardFills[appearance].join(', ')})`);
      }
      if (r.text < MIN_TEXT) out.push(`${r.id}: text ${r.text}:1`);
      return out;
    });
    expect(problems).toEqual([]);
  });

  test(`plain typography in a filled Card takes the Card's text color and paints nothing (${scheme})`, async ({ page }) => {
    const problems: string[] = [];
    let count = 0;
    for (const appearance of APPEARANCES) {
      const card = page.getByTestId(`filled-type-inherit-${scheme}-${appearance}`);
      const cardInk = await card.evaluate((el) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        ctx.fillStyle = getComputedStyle(el).color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
      });
      const readings = await read(page, `[data-testid="filled-type-inherit-${scheme}-${appearance}"] [data-inherit]`, 'data-inherit');
      count += readings.length;
      for (const r of readings) {
        if (r.own) problems.push(`${appearance} Card, ${r.id}: paints rgb(${r.own.join(', ')}) of its own`);
        if (!near(r.ink, cardInk)) problems.push(`${appearance} Card, ${r.id}: text rgb(${r.ink.join(', ')}), the Card's is rgb(${cardInk.join(', ')})`);
        if (r.text < MIN_TEXT) problems.push(`${appearance} Card, ${r.id}: text ${r.text}:1`);
      }
    }
    expect(count).toBe(8 * 5 * 2);
    expect(problems).toEqual([]);
  });
}

// ── Filled parts that paint no surface of their own ─────────────────────────────────────────────
//
// The same mistake in two more parts (fixtures/filled-typography-fixtures.tsx, FilledPartFixtures):
// `filled` on a part that paints no surface gave it the text color of a fill and no fill under it.
// `<Table><Caption danger filled>` drew its text at 1.0 to 1.14:1 on the light page and 1.1 to
// 1.32:1 on the dark one; `<Spinner filled>` drew its ring in a fill's text color, white on the
// light page (1.0 to 1.04:1). And a Spinner with an appearance of its own vanished on a fill of its
// color (`<Spinner secondary>` in `<Card secondary filled>`: neutral-600 on neutral-600). Decided:
// - a filled Caption and a filled Spinner paint nothing and take the text color an outline one of
//   their appearance has in the same place, as a filled Label does (the plain Text of that
//   appearance there: its appearance's text off a fill, the fill's text on one); the Caption's text
//   reads 4.5:1 and the Spinner's ring 3:1 on what they sit on;
// - a Spinner on a fill reaches 3:1 against the fill whatever its appearance and variant, as a
//   Progress value does (it takes the fill's text color), and a Caption's text 4.5:1;
// - a loading Button's Spinner reads 3:1 on the Button's own surface in every look, also when a
//   provider makes every Spinner filled;
// on the light page, the dark page, a Card and each of the eight filled Cards, straight on the
// surface and one Col deeper. A Label, List, ListItem and MenuLabel given `filled` are read there
// too, as the parts these should read like.

const MIN_RING = 3;

type PartReading = {
  id: string;
  kind: string;
  /** the element's own background, or null when it paints none */
  own: string | null;
  /** text: its lowest contrast on what is drawn under it; spinner and button: the ring's */
  contrast: number;
};

/** Every part of a scheme marked with `attribute` (`data-filled-part` by default): what a reader
 *  sees, with the opacity of the element and its ancestors and, for a `<caption>`, without its
 *  table's background (the caption is drawn outside the table's box, on what holds the table). */
async function readParts(page: import('@playwright/test').Page, scheme: string, attribute = 'data-filled-part') {
  return page.evaluate(({ scheme, attribute }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const mix = (a: Rgba, b: Rgba, t: number): Rgba => [0, 1, 2].map(i => a[i] * t + b[i] * (1 - t)).concat(1) as Rgba;
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    /** the chain of elements that paint under `el`, root first: a caption leaves out its table */
    const chainOf = (el: Element) => {
      const chain: Element[] = [];
      const caption = el.closest('caption');
      for (let n: Element | null = el; n; n = n.parentElement) if (!(caption && n === caption.parentElement)) chain.unshift(n);
      return chain;
    };
    /** the color seen where `top` is drawn as part of the last element of `chain` (or the ground
     *  there, without `top`): the backgrounds down the chain, each opacity group blended with what
     *  is under it, unless `opacity` is false */
    const seen = (chain: Element[], top: Rgba | null, opacity = true): Rgba => {
      const go = (i: number, under: Rgba): Rgba => {
        if (i === chain.length) return top ? over(top, under) : under;
        const style = getComputedStyle(chain[i]);
        const painted = go(i + 1, over(toRgba(style.backgroundColor), under));
        const alpha = parseFloat(style.opacity);
        return opacity && alpha < 1 ? mix(painted, under, alpha) : painted;
      };
      return go(0, [255, 255, 255, 1]);
    };
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    return Array.from(document.querySelectorAll<HTMLElement>(`[${attribute}^="${scheme}-"]`)).map((el) => {
      const id = el.getAttribute(attribute)!;
      const kind = el.dataset.partKind!;
      const target = kind === 'button' ? el.querySelector<HTMLElement>('.vane-spinner') : el;
      if (!target) return { id, kind, own: 'no spinner drawn', contrast: 0 };
      const bg = toRgba(getComputedStyle(target).backgroundColor);
      const own = kind === 'button' || bg[3] === 0 ? null : getComputedStyle(target).backgroundColor;
      let value = Infinity;
      if (kind === 'spinner' || kind === 'button') {
        const chain = chainOf(target);
        // A loading Button is disabled, and a disabled control is dimmed as a whole (opacity 0.5),
        // which the checklist exempts: its ring is read on the Button's own surface as drawn
        // inside the Button, before the dimming.
        const dim = kind !== 'button';
        value = contrast(seen(chain, toRgba(getComputedStyle(target).borderTopColor), dim), seen(chain, null, dim));
      } else {
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) {
          const parent = t.parentElement;
          if (!t.textContent?.trim() || !parent || parent.getClientRects().length === 0) continue;
          const chain = chainOf(parent);
          value = Math.min(value, contrast(seen(chain, toRgba(getComputedStyle(parent).color)), seen(chain, null)));
        }
      }
      return { id, kind, own, contrast: value === Infinity ? 0 : value };
    });
  }, { scheme, attribute }) as Promise<PartReading[]>;
}

test.describe('filled parts', () => {
  test.use({ sections: ['FilledPartFixtures'] });

  for (const scheme of SCHEMES) {
    test(`a filled Caption and a filled Spinner paint nothing and read on what they sit on, and a Spinner reads 3:1 on a fill whatever its appearance (${scheme})`, async ({ page }) => {
      const readings = await readParts(page, scheme);
      // 10 surfaces x (26 captions + 26 spinners + 9 of each one Col deeper + 9 of each of four
      // text parts + 27 loading Buttons + 9 under the provider)
      expect(readings).toHaveLength(10 * (26 + 26 + 18 + 36 + 27 + 9));
      const problems = readings.flatMap((r) => {
        const out: string[] = [];
        const filled = /^(caption|spinner)-filled-/.test(r.id.split('/')[1]);
        if (filled && r.own) out.push(`${r.id}: paints ${r.own} of its own`);
        const min = r.kind === 'spinner' || r.kind === 'button' ? MIN_RING : MIN_TEXT;
        if (r.contrast < min) out.push(`${r.id}: ${r.kind === 'spinner' || r.kind === 'button' ? 'ring' : 'text'} ${r.contrast}:1`);
        return out;
      });
      expect(problems).toEqual([]);
    });

    // A filled Spinner or Caption paints nothing, so it reads like a plain Text of its own
    // appearance on the same surface: the Text's color on the page and a Card (its appearance's
    // text), and on a fill the fill's text color, which a Text there takes. Straight on the surface
    // and one Col deeper, each against the Text straight on the surface. Before, `filled` swapped
    // in the light text of a fill of its appearance with no fill under it (a danger ring white on
    // the light page), and on a fill kept that color too (white on the amber warning fill).
    test(`a filled Spinner's ring and a filled Caption's text are the color of a plain Text of their appearance there, and read on it (${scheme})`, async ({ page }) => {
      const contrast = new Map((await readParts(page, scheme)).map(r => [r.id, r]));
      const inks = await readInks(page, scheme);
      // 10 surfaces x 2 kinds x 9 filled looks x (straight on the surface + one Col deeper)
      expect(inks).toHaveLength(10 * 2 * 9 * 2);
      const problems = inks.flatMap((r) => {
        const out: string[] = [];
        const what = r.kind === 'spinner' ? 'ring' : 'text';
        if (!r.text) out.push(`${r.id}: no ${r.appearance} Text drawn next to it`);
        else if (!near(r.ink, r.text, 2)) out.push(`${r.id}: ${what} rgba(${r.ink.join(', ')}), a ${r.appearance} Text there is rgba(${r.text.join(', ')})`);
        const read = contrast.get(r.id);
        const min = r.kind === 'spinner' ? MIN_RING : MIN_TEXT;
        if (!read || read.contrast < min) out.push(`${r.id}: ${what} ${read?.contrast ?? 'not read'}:1`);
        return out;
      });
      expect(problems).toEqual([]);
    });
  }
});

/** Every filled Caption and filled Spinner of a scheme (`data-filled-part`, straight and `-col`),
 *  with the color a reader sees it in (the Caption's text, the Spinner's ring), the appearance it
 *  resolved (`_`: none, so it inherits) and the color of the plain Text of that appearance straight
 *  on the same surface (`data-part-text`), all as rgba bytes. */
async function readInks(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    return Array.from(document.querySelectorAll<HTMLElement>(`[data-filled-part^="${scheme}-"]`))
      .filter(el => /\/(caption|spinner)-filled-/.test(el.dataset.filledPart!))
      .map((el) => {
        const id = el.dataset.filledPart!;
        const kind = el.dataset.partKind!;
        const appearance = el.getAttribute('data-appearance') ?? '_';
        const text = document.querySelector<HTMLElement>(`[data-part-text="${id.split('/')[0]}/${appearance}"]`);
        const style = getComputedStyle(el);
        return {
          id,
          kind,
          appearance,
          ink: toRgba(kind === 'spinner' ? style.borderTopColor : style.color),
          text: text ? toRgba(getComputedStyle(text).color) : null,
        };
      });
  }, scheme);
}

// ── Filled parts in nested fills ────────────────────────────────────────────────────────────────
//
// A filled Label, List (keeping its `transparent` default), MenuLabel, Spinner or Caption paints no
// surface of its own, so it has the color an outline one of the same appearance has in the same
// place: its appearance's text color off a fill, the fill's text color straight on one. The tests
// above read that on the page, a Card and the eight filled Cards. One level further it broke: in
// the second outline Card of a nested fill (`<Card success filled><Card><Card info filled><Card>`) a
// `<Label danger filled>` was drawn in the Card's ink while `<Label danger outline>` beside it was
// danger, and so were a MenuLabel, a List and a Spinner's ring; one level up the two agreed. So, in
// the light and the dark scheme, at every level the catalogue reads (fixtures/
// filled-typography-fixtures.tsx, NestedFilledPartFixtures: the page, a Card, straight on a fill,
// in an outline Card on it, in a fill inside that, in the second outline Card inside that and in a
// third fill inside that, with fills of every appearance at each fill level), straight on the
// surface and one Col deeper, each filled part with an appearance:
// - has the color of the outline one of the same appearance beside it (the text of a Label, List,
//   MenuLabel or Caption, the ring of a Spinner);
// - reads on what it sits on, its text at 4.5:1 and a Spinner's ring at 3:1, at every level but
//   the third fill. In the third fill an outline part keeps its own colors, the documented limit of
//   two levels (KNOWN_DEEP_FILL in catalogue.spec.ts pins the text it leaves under 4.5:1, and
//   component-usage.md documents it), so a filled one there is held to the outline one beside it
//   and its contrast is left to that pin. No pin covers a Spinner's ring there. What the outline
//   parts measure under the minimum there goes in the `third fill` annotation.

/** Every part of NestedFilledPartFixtures in a scheme, with the color a reader sees it in (the text
 *  of a Label, List, MenuLabel or Caption, the ring of a Spinner) as rgba bytes. */
async function readNestedInks(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const toRgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    return Array.from(document.querySelectorAll<HTMLElement>(`[data-nested-part^="${scheme}-"]`)).map((el) => {
      const kind = el.dataset.partKind!;
      let inkOf: Element = el;
      if (kind !== 'spinner') {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) {
          if (t.textContent?.trim() && t.parentElement && t.parentElement.getClientRects().length) { inkOf = t.parentElement; break; }
        }
      }
      const style = getComputedStyle(inkOf);
      return { id: el.getAttribute('data-nested-part')!, kind, ink: toRgba(kind === 'spinner' ? style.borderTopColor : style.color) };
    });
  }, scheme);
}

test.describe('filled parts in nested fills', () => {
  test.use({ sections: ['NestedFilledPartFixtures'] });

  for (const scheme of SCHEMES) {
    test(`a filled Label, List, MenuLabel, Spinner or Caption has the color of an outline one beside it at every level of nested fills, and reads there (${scheme})`, async ({ page }) => {
      const inks = new Map((await readNestedInks(page, scheme)).map(r => [r.id, r]));
      const reads = new Map((await readParts(page, scheme, 'data-nested-part')).map(r => [r.id, r]));
      // (the page + a Card + 8 chains x 5 levels) x 5 kinds x 8 appearances x 2 variants x
      // (straight + one Col deeper)
      expect(inks.size).toBe((2 + 8 * 5) * 5 * 8 * 2 * 2);
      expect(reads.size).toBe(inks.size);
      const problems: string[] = [];
      /** in the third fill: the outline parts under the minimum (the filled ones must match them),
       *  a count per kind, and the rings by name */
      const deepLow: Record<string, number> = {};
      const deepRings: string[] = [];
      let filled = 0;
      for (const [id, r] of inks) {
        const m = /^(.+)\/(\w+)-filled-(\w+)(-col)?$/.exec(id);
        if (!m) continue;
        filled++;
        const [, surface, kind, appearance, col = ''] = m;
        const what = kind === 'spinner' ? 'ring' : 'text';
        const level = surface.includes('.') ? surface.split('.')[1] : surface.slice(`${scheme}-`.length);
        const twinId = `${surface}/${kind}-outline-${appearance}${col}`;
        const twin = inks.get(twinId);
        if (!twin) problems.push(`${id}: no outline ${kind} beside it`);
        else if (!near(r.ink, twin.ink, 2)) problems.push(`${id}: ${what} rgba(${r.ink.join(', ')}), the outline one beside it rgba(${twin.ink.join(', ')})`);
        const min = kind === 'spinner' ? MIN_RING : MIN_TEXT;
        const read = reads.get(id);
        if (level === 'deep') {
          const outline = reads.get(twinId);
          if (outline && outline.contrast < min) {
            deepLow[kind] = (deepLow[kind] ?? 0) + 1;
            if (kind === 'spinner') deepRings.push(`${twinId} ${outline.contrast}:1`);
          }
          continue;
        }
        if (read?.own) problems.push(`${id}: paints ${read.own} of its own`);
        if (!read || read.contrast < min) problems.push(`${id}: ${what} ${read?.contrast ?? 'not read'}:1`);
      }
      test.info().annotations.push({ type: 'third fill', description: JSON.stringify({ outlineUnderMinimum: deepLow, rings: deepRings }) });
      // the filled half of every set
      expect(filled).toBe(inks.size / 2);
      expect(problems).toEqual([]);
    });
  }
});

// ── A List that paints its own background ───────────────────────────────────────────────────────
//
// A List is transparent by default, but clearing that (`<List danger filled transparent={false}>`,
// as listDefaults documents it, or a provider default `list: { transparent: false }`) paints its
// appearance's background behind the whole list: the fill of a filled List, the tint of an outline
// one (fixtures/filled-typography-fixtures.tsx, FilledListFixtures). FILLED TYPOGRAPHY gave every
// filled List the text color an outline List of its appearance has in the same place (its
// appearance's text off a fill, the fill's text on one), which is right for a List that paints
// nothing, and drew danger text on the danger fill when it paints the fill (in 1.19.0 it drew
// the fill's own text color there). And on a filled Card the List takes the Card's text color, which
// reads on the Card's fill, not on a fill or tint of the List's own. A reader needs the text of the
// List to read on what the List paints under it, whatever it sits on, so, in the light and the dark
// scheme, on the page, a Card and each of the eight filled Cards, straight on the surface and one
// Col deeper:
// - a filled List with an appearance paints the fill a filled Card of that appearance paints;
// - its text (a plain item, an item beside its icon, a Text inside an item) reads 4.5:1 on what is
//   drawn under it, the numbers of an ordered list 4.5:1 and the bullets and icons 3:1.

type ListReading = {
  id: string;
  /** the List's own background over what is under it, as rgb bytes, or null when it paints none */
  own: number[] | null;
  /** the lowest contrast of its text on what is drawn under it */
  text: number;
  /** each marker drawn (`disc` or `decimal`), by the number of its item, and its contrast on the List */
  markers: { item: number; type: string; contrast: number }[];
  /** the contrast of each item icon on what is drawn under it */
  icons: number[];
};

/** Every painted List of a scheme (`data-painted-list`): what a reader sees, with the opacity of the
 *  element and its ancestors. */
async function readPaintedLists(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    const toRgba = (color: string): Rgba => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba): Rgba => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
    const mix = (a: Rgba, b: Rgba, t: number): Rgba => [0, 1, 2].map(i => a[i] * t + b[i] * (1 - t)).concat(1) as Rgba;
    const luminance = (c: Rgba) => {
      const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    const chainOf = (el: Element) => {
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
      return chain;
    };
    /** the color seen where `top` is drawn as part of `el` (or the ground there, without `top`):
     *  the backgrounds down to it, each opacity group blended with what is under it */
    const seen = (el: Element, top: Rgba | null): Rgba => {
      const chain = chainOf(el);
      const go = (i: number, under: Rgba): Rgba => {
        if (i === chain.length) return top ? over(top, under) : under;
        const style = getComputedStyle(chain[i]);
        const painted = go(i + 1, over(toRgba(style.backgroundColor), under));
        const alpha = parseFloat(style.opacity);
        return alpha < 1 ? mix(painted, under, alpha) : painted;
      };
      return go(0, [255, 255, 255, 1]);
    };
    const readOn = (el: Element, color: string) => contrast(seen(el, toRgba(color)), seen(el, null));
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    return Array.from(document.querySelectorAll<HTMLElement>(`[data-painted-list^="${scheme}-"]`)).map((list) => {
      const own = toRgba(getComputedStyle(list).backgroundColor)[3] > 0 ? seen(list, null).slice(0, 3) : null;
      let text = Infinity;
      const walker = document.createTreeWalker(list, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const parent = t.parentElement;
        if (!t.textContent?.trim() || !parent || parent.getClientRects().length === 0) continue;
        text = Math.min(text, readOn(parent, getComputedStyle(parent).color));
      }
      // a marker sits in the List's indent, outside its item, on what the List paints
      const markers = Array.from(list.querySelectorAll<HTMLElement>(':scope > li'))
        .map((li, i) => ({ item: i + 1, type: getComputedStyle(li).listStyleType, contrast: readOn(list, getComputedStyle(li, '::marker').color) }))
        .filter(m => m.type !== 'none');
      const icons = Array.from(list.querySelectorAll<SVGElement>(':scope > li .vane-list-item-icon svg'))
        .map(svg => readOn(svg, getComputedStyle(svg).color));
      return { id: list.dataset.paintedList!, own, text: text === Infinity ? 0 : text, markers, icons };
    });
  }, scheme) as Promise<ListReading[]>;
}

/** The fill of each appearance in a scheme: what a filled Card of it paints, as rgb bytes. */
async function cardFillsOf(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const out: Record<string, number[]> = {};
    for (const card of Array.from(document.querySelectorAll<HTMLElement>(`[data-testid^="painted-list-${scheme}-fill-"]`))) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = getComputedStyle(card).backgroundColor;
      ctx.fillRect(0, 0, 1, 1);
      out[card.dataset.testid!.replace(`painted-list-${scheme}-fill-`, '')] = Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }
    return out;
  }, scheme);
}

/** What a reader cannot read in a painted List, one line each. */
function listProblems(readings: ListReading[], cardFills: Record<string, number[]>) {
  return readings.flatMap((r) => {
    const out: string[] = [];
    const [, variant, appearance] = r.id.split('/')[1].replace(/-col$/, '').split('-');
    if (variant === 'filled' && appearance !== '_') {
      if (!r.own) out.push(`${r.id}: paints no fill of its own`);
      else if (!near(r.own, cardFills[appearance])) out.push(`${r.id}: paints rgb(${r.own.join(', ')}), the ${appearance} fill is rgb(${cardFills[appearance].join(', ')})`);
    }
    if (r.text < MIN_TEXT) out.push(`${r.id}: text ${r.text}:1`);
    if (r.markers.length !== 2) out.push(`${r.id}: ${r.markers.length} markers drawn, 2 expected`);
    for (const m of r.markers) {
      const min = m.type === 'decimal' ? MIN_TEXT : MIN_RING;
      if (m.contrast < min) out.push(`${r.id}: ${m.type} marker of item ${m.item}, ${m.contrast}:1`);
    }
    if (r.icons.length !== 1) out.push(`${r.id}: ${r.icons.length} icons drawn, 1 expected`);
    for (const icon of r.icons) if (icon < MIN_RING) out.push(`${r.id}: icon ${icon}:1`);
    return out;
  });
}

test.describe('a List that paints its own background', () => {
  test.use({ sections: ['FilledListFixtures'] });

  for (const scheme of SCHEMES) {
    // The regression: in 1.19.0 a filled List that paints its fill drew the fill's own text color on
    // it, on every surface.
    test(`a filled List that paints its fill reads on it, on the page, a Card and every filled Card (${scheme})`, async ({ page }) => {
      const cardFills = await cardFillsOf(page, scheme);
      expect(Object.keys(cardFills)).toHaveLength(APPEARANCES.length);
      const readings = (await readPaintedLists(page, scheme)).filter(r => /\/(prop|provider)-filled-/.test(r.id));
      // 10 surfaces x (9 by the prop + 8 by a provider) x (straight + one Col deeper)
      expect(readings).toHaveLength(10 * 17 * 2);
      expect(listProblems(readings, cardFills)).toEqual([]);
    });

    // The same mistake one variant over: an outline List that paints its tint takes a filled Card's
    // text color, which reads on the Card's fill and not on the tint (in 1.19.0 too).
    test(`an outline List that paints its tint reads on it, on the page, a Card and every filled Card (${scheme})`, async ({ page }) => {
      const cardFills = await cardFillsOf(page, scheme);
      const readings = (await readPaintedLists(page, scheme)).filter(r => /\/prop-outline-/.test(r.id));
      // 10 surfaces x 8 appearances x (straight + one Col deeper)
      expect(readings).toHaveLength(10 * 8 * 2);
      expect(listProblems(readings, cardFills)).toEqual([]);
    });
  }
});

// ── A Link in a filled part ─────────────────────────────────────────────────────────────────────
//
// A filled Label, List, MenuLabel or Caption paints nothing, so a plain Link in it has the color a
// Link has in an outline one of the same appearance beside it (fixtures/filled-typography-
// fixtures.tsx, FilledPartLinkFixtures). `filled` handed the Link the fill's text color through
// --link-text, with no fill under it: a Link in `<Label danger filled>`, `<MenuLabel filled>` or
// `<Caption filled>` was white on the light page (1.0:1) and near-black on the dark one. So, in the
// light and the dark scheme, on the page, a Card and a filled accent and warning Card, in four
// appearances (none, accent, danger, warning), with the Link straight in the part and one span
// deeper, each Link in a filled part:
// - has the color of the Link in the outline part beside it;
// - reads 4.5:1 on what it sits on wherever that one does. Where the outline one does not (its
//   count goes in the `outline under 4.5:1` annotation), the filled one is held to its color.

/** Every Link of FilledPartLinkFixtures in a scheme: its color as rgba bytes and its contrast on
 *  what is drawn under it (a caption's without its table's background: it is drawn outside the
 *  table's box). */
async function readPartLinks(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    return Array.from(document.querySelectorAll<HTMLElement>(`[data-part-link^="${scheme}-"]`)).map((link) => {
      const caption = link.closest('caption');
      const chain: Element[] = [];
      for (let n: Element | null = link; n; n = n.parentElement) if (!(caption && n === caption.parentElement)) chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const ink = over(toRgba(getComputedStyle(link).color), ground);
      return { id: link.dataset.partLink!, ink: ink.slice(0, 3).map(Math.round), contrast: contrast(ink, ground) };
    });
  }, scheme);
}

test.describe('a Link in a filled part', () => {
  test.use({ sections: ['FilledPartLinkFixtures'] });

  for (const scheme of SCHEMES) {
    test(`a plain Link in a filled Label, List, MenuLabel or Caption has the color of a Link in an outline one beside it, and reads where that one does (${scheme})`, async ({ page }) => {
      const links = new Map((await readPartLinks(page, scheme)).map(r => [r.id, r]));
      // 4 surfaces x 4 appearances x 4 parts x 2 variants x (straight + one span deeper)
      expect(links.size).toBe(4 * 4 * 4 * 2 * 2);
      const problems: string[] = [];
      let outlineLow = 0;
      let filled = 0;
      for (const [id, r] of links) {
        if (!/\/\w+-filled-/.test(id)) continue;
        filled++;
        const twinId = id.replace('-filled-', '-outline-');
        const twin = links.get(twinId);
        if (!twin) { problems.push(`${id}: no Link in an outline part beside it`); continue; }
        if (!near(r.ink, twin.ink, 2)) problems.push(`${id}: rgb(${r.ink.join(', ')}) at ${r.contrast}:1, in the outline part rgb(${twin.ink.join(', ')}) at ${twin.contrast}:1`);
        if (twin.contrast < MIN_TEXT) outlineLow++;
        else if (r.contrast < MIN_TEXT) problems.push(`${id}: ${r.contrast}:1, in the outline part ${twin.contrast}:1`);
      }
      test.info().annotations.push({ type: 'outline under 4.5:1', description: String(outlineLow) });
      expect(filled).toBe(links.size / 2);
      expect(problems).toEqual([]);
    });
  }
});

// ── Drawn beside a fill ─────────────────────────────────────────────────────────────────────────
//
// A part can belong to a filled component in its markup and be drawn outside the box that
// component fills (fixtures/filled-typography-fixtures.tsx, BesideFillFixtures). The fill's text
// color reaching it is the mistake a filled Table's caption made (table-caption.spec.ts). Here:
// - the marker of a filled ListItem: the item paints its fill, and the bullet or number is drawn
//   outside it, in the List's indent, on what holds the List. It took the item's text color, the
//   fill's, so the marker of `<ListItem danger filled>` was white on the light page. A bullet reads
//   3:1 and a number 4.5:1 on what is drawn under it, in every appearance, on the page, a Card and
//   every filled Card, in the light and the dark scheme;
// - the description and the error of a Field that renders a filled control, and the text of a
//   Label around a filled Input, are drawn outside the control: they have the color of the same
//   messages and text beside an outline control of the appearance, and read 4.5:1 wherever those
//   do. These hold already (the Field hands `filled` to its control, and a Label's text is no part
//   of the Input); they are checked so that they keep holding.

/** The markers of the filled ListItems of BesideFillFixtures in a scheme, each with its contrast on
 *  what is drawn under it: the backgrounds that hold the List, not the item's own fill. */
async function readBesideMarkers(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    return Array.from(document.querySelectorAll<HTMLElement>(`[data-beside-marker^="${scheme}-"]`)).map((li) => {
      const chain: Element[] = [];
      for (let n: Element | null = li.parentElement; n; n = n.parentElement) chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const marker = getComputedStyle(li, '::marker');
      const style = getComputedStyle(li);
      return {
        id: li.dataset.besideMarker!,
        type: style.listStyleType,
        outside: style.listStylePosition === 'outside',
        paints: toRgba(style.backgroundColor)[3] > 0,
        contrast: contrast(over(toRgba(marker.color), ground), ground),
        marker: marker.color,
      };
    });
  }, scheme);
}

/** The text of the Field messages and Label texts of BesideFillFixtures in a scheme, by id
 *  (`<data-beside-field or -label>#<part>`), with its color as rgba bytes and its contrast on what
 *  is drawn under it. */
async function readBesideTexts(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    const read = (id: string, el: Element) => {
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) chain.unshift(n);
      const ground = chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
      const ink = over(toRgba(getComputedStyle(el).color), ground);
      return { id, ink: ink.slice(0, 3).map(Math.round), contrast: contrast(ink, ground) };
    };
    const out: { id: string; ink: number[]; contrast: number }[] = [];
    for (const field of Array.from(document.querySelectorAll<HTMLElement>(`[data-beside-field^="${scheme}-"]`))) {
      for (const [part, selector] of [['label', '.vane-label'], ['description', '.vane-field-description'], ['error', '.vane-field-error']]) {
        const el = field.querySelector(selector);
        if (el) out.push(read(`${field.dataset.besideField}#${part}`, el));
      }
    }
    for (const label of Array.from(document.querySelectorAll<HTMLElement>(`[data-beside-label^="${scheme}-"]`))) {
      const el = label.querySelector('.vane-label-text');
      if (el) out.push(read(`${label.dataset.besideLabel}#text`, el));
    }
    return out;
  }, scheme);
}

test.describe('drawn beside a fill', () => {
  test.use({ sections: ['BesideFillFixtures'] });

  for (const scheme of SCHEMES) {
    test(`the marker of a filled ListItem, drawn outside its fill, reads on what holds the List: a bullet 3:1, a number 4.5:1 (${scheme})`, async ({ page }) => {
      const markers = await readBesideMarkers(page, scheme);
      // 10 surfaces x 9 appearances x (bullets + numbers)
      expect(markers).toHaveLength(10 * 9 * 2);
      const problems = markers.flatMap((m) => {
        const out: string[] = [];
        // what makes this case: a fill on the item and its marker outside it. An item with no
        // appearance of its own (`_`) inherits none here and paints nothing; its marker is checked all
        // the same
        if (!m.paints && !/\/_-/.test(m.id)) out.push(`${m.id}: the filled item paints no fill`);
        if (!m.outside) out.push(`${m.id}: the marker is not drawn outside the item`);
        const min = m.type === 'decimal' ? MIN_TEXT : MIN_RING;
        if (m.contrast < min) out.push(`${m.id}: ${m.type} marker ${m.marker} at ${m.contrast}:1`);
        return out;
      });
      expect(problems).toEqual([]);
    });

    test(`the messages of a Field around a filled control and the text of a Label around a filled Input have the color they have beside an outline control, and read where those do (${scheme})`, async ({ page }) => {
      const texts = new Map((await readBesideTexts(page, scheme)).map(r => [r.id, r]));
      // 10 surfaces x 9 appearances x 2 variants x (a Field's label, description and error + a Label's text)
      expect(texts.size).toBe(10 * 9 * 2 * 4);
      const problems: string[] = [];
      for (const [id, r] of texts) {
        if (!/\/filled-/.test(id)) continue;
        const twin = texts.get(id.replace('/filled-', '/outline-'));
        if (!twin) { problems.push(`${id}: nothing beside an outline control`); continue; }
        if (!near(r.ink, twin.ink, 2)) problems.push(`${id}: rgb(${r.ink.join(', ')}), beside an outline control rgb(${twin.ink.join(', ')})`);
        if (twin.contrast >= MIN_TEXT && r.contrast < MIN_TEXT) problems.push(`${id}: ${r.contrast}:1, beside an outline control ${twin.contrast}:1`);
      }
      expect(problems).toEqual([]);
    });
  }
});

// ── What sits in a filled part that paints nothing ──────────────────────────────────────────────
//
// A filled Label, List (keeping its `transparent` default), MenuLabel or Caption paints no surface
// of its own, but it still carries `data-variant="filled"`, and the rules that give what sits on a
// fill the fill's treatment are keyed to any filled element around it: ON A FILL (a Text or Link
// with an appearance takes the text color around it), FILL STEPS (a ghost component takes the
// hover and pressed steps of the filled element around it) and, for a Caption, which is a layout
// part, FOCUS RING ON A FILL and --vane-fill-ink (rings, toggle edges, a dot's edge and a Progress
// value in the part's own fill text). So `<Label danger filled>` gave an accent Link in it the
// label's danger color, and a filled Caption handed its content the ring and edges of a fill it
// does not paint. A NavLink or MenuItem at rest paints no surface either. Such a part paints
// nothing, so what sits in a filled one has to look as it does in the outline one of the same
// appearance beside it (fixtures/filled-typography-fixtures.tsx, FilledPartContentFixtures). In
// the light and the dark scheme, on the page, a Card and a filled accent, warning and primary
// Card, in four appearances (none, accent, danger, warning), straight in the part and one span
// deeper:
// - a Text and a Link, with an appearance of their own and without, have the color they have in
//   the outline part and read 4.5:1 where those do;
// - a ghost Button (default and danger) has the text and background it has in the outline part,
//   at rest, hovered and pressed, and its text reads 4.5:1 on them where that one's does;
// - a Link and a ghost Button draw the focus ring they draw in the outline part, at 3:1 where
//   that one's is;
// - a Checkbox (unchecked and checked) and a Switch draw the edge and box they draw there, a
//   dot-only Badge (outline success and filled warning) its dot and edge, a Progress its value and
//   track, and each shows 3:1 on what it sits on where that one does;
// - in a NavLink and a MenuItem at rest, filled and outline, the same for a Text and a dot; under
//   the pointer and pressed a filled one paints its fill, and a Text in it reads 4.5:1 on that.
// A Label, a List or a ListItem with no appearance of its own carries no variant (`<Label filled>`
// renders no `data-variant`), so it is drawn as a control that holds today.
// The same mistake one variant over: an outline part with an appearance paints nothing either, but
// it declares the variables of its own appearance and variant (--bg-hover-color, --link-text),
// which the ON A FILL and FILL STEPS rules take with `inherit` or as a fallback from the nearest
// element that declares them. On a fill a plain Link in `<Label danger>` was the blue link color
// on the accent fill (1.0:1), its focus ring too, and a ghost Button in it hovered painted the
// danger tint under the fill's white text (1.2 to 1.5:1). What has an appearance of its own (and
// a plain Link) does not take the part's colors in either variant, so in a part that paints
// nothing, filled or outline, it looks as it does straight on the same surface, at rest, hovered,
// pressed and focused, and reads where that one does.
// A ListItem with an appearance given `filled` paints its fill, so what sits in it is on a real
// fill and takes the fill's treatment: a ghost Button there has the item's text color, and it and
// a Link read 4.5:1 on the item's fill.

/** The colors a child of a part is drawn in, each as rgb bytes composited over what is under it,
 *  by property (`ink`, `bg`, `edge`, `ring`, `value`, `track`), and the contrast a reader needs it
 *  to reach (`ratio`): text on what is drawn under it, a toggle's edge or box, a dot or its edge on
 *  the ground, a Progress value on its track. */
type ChildPaint = { id: string; colors: Record<string, number[]>; ratio: number; min: number };

/** Every child of FilledPartContentFixtures (`data-in-part`) or the painted ListItem
 *  (`data-in-painted`) in a scheme whose id matches `filter` (a regular expression source). With
 *  `ring`, the focus ring of each Link and Button: focused one by one by script after a key press
 *  (so it shows as with Tab), read on what is under it. */
async function readContent(page: import('@playwright/test').Page, scheme: string, { attribute = 'data-in-part', filter = '', ring = false } = {}) {
  if (ring) await page.keyboard.press('Shift');
  return page.evaluate(({ scheme, attribute, filter, ring }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    const rgb = (c: Rgba) => c.slice(0, 3).map(Math.round);
    /** what is drawn under `el` (without its own background): the backgrounds of its ancestors,
     *  but a caption's table (a caption is drawn outside the table's box) */
    const groundOf = (el: Element): Rgba => {
      const caption = el.closest('caption');
      const chain: Element[] = [];
      for (let n = el.parentElement; n; n = n.parentElement) if (!(caption && n === caption.parentElement)) chain.unshift(n);
      return chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
    };
    /** the colors of a box-shadow, outermost layer first, without the transparent ones */
    const shadowColors = (shadow: string) => (shadow.match(/(rgba?|oklch|oklab|color|lab|lch|hsla?)\([^)]*\)/g) ?? []).map(toRgba).filter(c => c[3] > 0);
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    const out: { id: string; colors: Record<string, number[]>; ratio: number; min: number }[] = [];
    const pattern = new RegExp(filter);
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[${attribute}^="${scheme}"]`))) {
      const id = el.getAttribute(attribute)!;
      if (!pattern.test(id)) continue;
      const child = id.split('#')[1];
      const ground = groundOf(el);
      const style = getComputedStyle(el);
      if (ring) {
        if (!/^(link|button)/.test(child)) continue;
        el.focus();
        if (document.activeElement !== el || !el.matches(':focus-visible')) { out.push({ id, colors: {}, ratio: 0, min: 3 }); continue; }
        el.getAnimations().forEach(a => a.finish());
        const focused = getComputedStyle(el);
        const color = focused.outlineStyle === 'none' || parseFloat(focused.outlineWidth) === 0 ? toRgba('transparent') : toRgba(focused.outlineColor);
        const shown = over(color, ground);
        out.push({ id, colors: { ring: rgb(shown) }, ratio: contrast(shown, ground), min: 3 });
        el.blur();
        continue;
      }
      if (/^(text|link)/.test(child)) {
        const ink = over(toRgba(style.color), ground);
        out.push({ id, colors: { ink: rgb(ink) }, ratio: contrast(ink, ground), min: 4.5 });
      } else if (child.startsWith('button')) {
        const bg = over(toRgba(style.backgroundColor), ground);
        const ink = over(toRgba(style.color), bg);
        out.push({ id, colors: { ink: rgb(ink), bg: rgb(bg) }, ratio: contrast(ink, bg), min: 4.5 });
      } else if (/^(checkbox|switch)/.test(child)) {
        const bg = over(toRgba(style.backgroundColor), ground);
        const edge = over(toRgba(style.borderTopColor), ground);
        out.push({ id, colors: { bg: rgb(bg), edge: rgb(edge) }, ratio: Math.max(contrast(bg, ground), contrast(edge, ground)), min: 3 });
      } else if (child.startsWith('dot')) {
        const bg = over(toRgba(style.backgroundColor), ground);
        const edges = shadowColors(style.boxShadow).map(c => over(c, ground));
        const edge = edges[edges.length - 1] ?? ground;
        out.push({ id, colors: { bg: rgb(bg), edge: rgb(edge) }, ratio: Math.max(contrast(bg, ground), ...edges.map(e => contrast(e, ground))), min: 3 });
      } else if (child === 'progress') {
        const track = over(toRgba(style.backgroundColor), ground);
        const fill = el.querySelector<HTMLElement>('.vane-progress-fill');
        const value = fill ? over(toRgba(getComputedStyle(fill).backgroundColor), track) : track;
        const edges = shadowColors(style.boxShadow).map(c => rgb(over(c, ground)));
        out.push({ id, colors: { value: rgb(value), track: rgb(track), ...(edges.length ? { trackEdge: edges[edges.length - 1] } : {}) }, ratio: contrast(value, track), min: 3 });
      }
    }
    (document.activeElement as HTMLElement | null)?.blur();
    return out;
  }, { scheme, attribute, filter, ring }) as Promise<ChildPaint[]>;
}

const paintOf = (r: ChildPaint) => Object.entries(r.colors).map(([k, c]) => `${k} rgb(${c.join(', ')})`).join(', ');

/** What differs between each child of a filled part and the same child of the outline part beside
 *  it: a color more than 2 per channel apart, or a ratio under the minimum where the outline one
 *  reaches it. Returns the problems and the number of outline children under their minimum. */
function againstTwins(readings: ChildPaint[], state = '') {
  const byId = new Map(readings.map(r => [r.id, r]));
  const problems: string[] = [];
  let outlineLow = 0;
  let compared = 0;
  for (const [id, r] of byId) {
    if (!/\/\w+-filled-/.test(id)) continue;
    const twin = byId.get(id.replace('-filled-', '-outline-'));
    if (!twin) { problems.push(`${id}: nothing in an outline part beside it`); continue; }
    compared++;
    const keys = new Set([...Object.keys(r.colors), ...Object.keys(twin.colors)]);
    const differs = [...keys].some(k => !r.colors[k] || !twin.colors[k] || !near(r.colors[k], twin.colors[k], 2));
    if (differs) problems.push(`${id}${state}: ${paintOf(r)} at ${r.ratio}:1, in the outline part ${paintOf(twin)} at ${twin.ratio}:1`);
    if (twin.ratio < twin.min) outlineLow++;
    else if (r.ratio < r.min) problems.push(`${id}${state}: ${r.ratio}:1, in the outline part ${twin.ratio}:1`);
  }
  return { problems, outlineLow, compared };
}

/** What differs between each child with an appearance of its own (and each plain Link) in a part,
 *  filled or outline, and the same child straight on the same surface, in no part: a color more
 *  than 2 per channel apart, or a ratio under the minimum where that one reaches it. */
function againstBeside(readings: ChildPaint[], state = '') {
  const byId = new Map(readings.map(r => [r.id, r]));
  const problems: string[] = [];
  let compared = 0;
  for (const [id, r] of byId) {
    const [surface, rest] = id.split('/');
    const child = rest.split('#')[1];
    if (rest.startsWith('beside#') || child === 'text') continue;
    const beside = byId.get(`${surface}/beside#${child}`);
    if (!beside) { problems.push(`${id}: nothing beside the parts`); continue; }
    compared++;
    const keys = new Set([...Object.keys(r.colors), ...Object.keys(beside.colors)]);
    const differs = [...keys].some(k => !r.colors[k] || !beside.colors[k] || !near(r.colors[k], beside.colors[k], 2));
    if (differs) problems.push(`${id}${state}: ${paintOf(r)} at ${r.ratio}:1, straight on the surface ${paintOf(beside)} at ${beside.ratio}:1`);
    else if (beside.ratio >= beside.min && r.ratio < r.min) problems.push(`${id}${state}: ${r.ratio}:1, straight on the surface ${beside.ratio}:1`);
  }
  return { problems, compared };
}

/** Parts in a scheme: 5 surfaces x (4 parts x 4 appearances + the ListItem with none) x 2 variants x
 *  (straight + one span deeper). Items: 5 surfaces x 2 items x 4 appearances x 2 variants. */
const PART_LOOKS = CONTENT_SURFACES.length * (4 * CONTENT_APPEARANCES.length + 1) * 2 * 2;
const ITEM_LOOKS = CONTENT_SURFACES.length * 2 * CONTENT_APPEARANCES.length * 2;

test.describe('what sits in a filled part', () => {
  test.use({ sections: ['FilledPartContentFixtures'] });

  test.beforeEach(async ({ page }) => {
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  });

  for (const scheme of SCHEMES) {
    test(`a Text, a Link, a ghost Button, a Checkbox, a Switch, a dot and a Progress in a filled Label, List, MenuLabel, Caption or ListItem look as they do in an outline one beside it, and read where those do (${scheme})`, async ({ page }) => {
      const readings = await readContent(page, scheme, { filter: '/(label|list|menuLabel|caption|listItem)-' });
      expect(readings).toHaveLength(PART_LOOKS * PART_CONTENT.length);
      const { problems, outlineLow, compared } = againstTwins(readings);
      test.info().annotations.push({ type: 'outline under its minimum', description: String(outlineLow) });
      expect(compared).toBe(readings.length / 2);
      expect(problems).toEqual([]);
    });

    test(`a ghost Button in a filled Label, List, MenuLabel, Caption or ListItem paints the hover and pressed steps it paints in an outline one beside it, and its text reads 4.5:1 on them (${scheme})`, async ({ page }) => {
      // the hover and pressed states, forced on every ghost Button of the scheme at once
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-in-part^="${scheme}-"][data-in-part*="#button"]:not([data-in-part*="/beside#"])` });
      expect(nodeIds).toHaveLength(PART_LOOKS * 2);
      const problems: string[] = [];
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
        const readings = await readContent(page, scheme, { filter: '/(label|list|menuLabel|caption|listItem)-.*#button' });
        expect(readings).toHaveLength(PART_LOOKS * 2);
        problems.push(...againstTwins(readings, ` ${state}`).problems);
      }
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
      await cdp.detach();
      expect(problems).toEqual([]);
    });

    test(`a Link and a ghost Button in a filled Label, List, MenuLabel, Caption or ListItem draw the focus ring they draw in an outline one beside it, at 3:1 where that one is (${scheme})`, async ({ page }) => {
      const rings = await readContent(page, scheme, { filter: '/(label|list|menuLabel|caption|listItem)-', ring: true });
      // two Links and two Buttons in each part
      expect(rings).toHaveLength(PART_LOOKS * 4);
      expect(rings.filter(r => !r.colors.ring).map(r => r.id), 'controls that took no visible keyboard focus').toEqual([]);
      const { problems, outlineLow } = againstTwins(rings);
      test.info().annotations.push({ type: 'outline ring under 3:1', description: String(outlineLow) });
      expect(problems).toEqual([]);
    });

    // The same mistake one variant over (above): the outline parts too, against the same child
    // straight on the surface.
    test(`what has an appearance of its own, and a plain Link, in a Label, List, MenuLabel, Caption or ListItem that paints nothing, filled or outline, looks as it does straight on the surface, and reads where that does (${scheme})`, async ({ page }) => {
      const readings = await readContent(page, scheme, { filter: '/(label|list|menuLabel|caption|listItem|beside)[-#]' });
      expect(readings).toHaveLength((PART_LOOKS + CONTENT_SURFACES.length) * PART_CONTENT.length);
      const problems = againstBeside(readings).problems;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-in-part^="${scheme}-"][data-in-part*="#button"]:not([data-in-part*="/navLink-"], [data-in-part*="/menuItem-"])` });
      expect(nodeIds).toHaveLength((PART_LOOKS + CONTENT_SURFACES.length) * 2);
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
        problems.push(...againstBeside(await readContent(page, scheme, { filter: '#button' }), ` ${state}`).problems);
      }
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
      await cdp.detach();
      const rings = await readContent(page, scheme, { filter: '/(label|list|menuLabel|caption|listItem|beside)[-#]', ring: true });
      expect(rings.filter(r => !r.colors.ring).map(r => r.id), 'controls that took no visible keyboard focus').toEqual([]);
      problems.push(...againstBeside(rings, ' focused').problems);
      expect(problems).toEqual([]);
    });

    test(`a Text and a dot in a filled NavLink or MenuItem at rest look as they do in an outline one, and read where those do (${scheme})`, async ({ page }) => {
      const readings = await readContent(page, scheme, { filter: '/(navLink|menuItem)-' });
      expect(readings).toHaveLength(ITEM_LOOKS * ITEM_CONTENT.length);
      const { problems, outlineLow } = againstTwins(readings);
      test.info().annotations.push({ type: 'outline under its minimum', description: String(outlineLow) });
      expect(problems).toEqual([]);
    });

    // Under the pointer and pressed a filled NavLink or MenuItem paints its fill's steps and takes
    // the fill's text with it, so a Text in it, with an appearance of its own or none, is on a fill
    // then and reads on it (it does today: a fix for the item at rest must keep this).
    test(`a Text in a filled NavLink or MenuItem reads on the fill it paints under the pointer and pressed (${scheme})`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `:is(.vane-nav-link, .vane-menu-item):has([data-in-part^="${scheme}-"])` });
      expect(nodeIds).toHaveLength(ITEM_LOOKS);
      const problems: string[] = [];
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
        const readings = await readContent(page, scheme, { filter: '/(navLink|menuItem)-filled-.*#text' });
        expect(readings).toHaveLength(ITEM_LOOKS / 2 * 2);
        for (const r of readings) if (r.ratio < r.min) problems.push(`${r.id} ${state}: ${paintOf(r)} at ${r.ratio}:1`);
      }
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
      await cdp.detach();
      expect(problems).toEqual([]);
    });
  }

  test('a ghost Button and a Link in a filled ListItem that paints its fill take the fill\'s text color and read 4.5:1 on it, in both schemes', async ({ page }) => {
    const problems: string[] = [];
    for (const scheme of SCHEMES) {
      const item = page.locator(`[data-in-painted-item="${scheme}"]`);
      const { paints, ink } = await item.evaluate((el) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        const bytes = (color: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = 'rgba(0, 0, 0, 0)'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return Array.from(ctx.getImageData(0, 0, 1, 1).data); };
        const style = getComputedStyle(el);
        return { paints: bytes(style.backgroundColor)[3] === 255, ink: bytes(style.color).slice(0, 3) };
      });
      expect(paints, `the filled danger ListItem paints its fill (${scheme})`).toBe(true);
      const readings = await readContent(page, scheme, { attribute: 'data-in-painted' });
      expect(readings).toHaveLength(2);
      for (const r of readings) {
        if (r.ratio < r.min) problems.push(`${r.id}: ${paintOf(r)} at ${r.ratio}:1 on the item's fill`);
        if (r.id.endsWith('#button') && !near(r.colors.ink, ink, 2)) problems.push(`${r.id}: text rgb(${r.colors.ink.join(', ')}), the item's rgb(${ink.join(', ')})`);
      }
    }
    expect(problems).toEqual([]);
  });
});

// ── The messages of a Field in a filled part ────────────────────────────────────────────────────
//
// A Field's description and error pin the secondary and the danger appearance, tuned for the page,
// and take the text color of a fill they sit on (a filled Card, Row or Section, or the Field itself
// given a filled look), as every text that paints no surface of its own does. The rule that did it
// was keyed to any filled element around the Field, so in a filled Label, List or Caption, which
// paint nothing, the messages took the part's own text color: in `<Label danger filled>` on the
// light page the description was danger text, in `<Label accent filled>` both messages accent
// text, where an outline Label leaves them as they are. field.test.tsx pinned that rule's selector
// text, so it could not be narrowed with the others. Such a part is no fill for what sits in it
// (fixtures/filled-typography-fixtures.tsx, FilledFieldMessageFixtures). In the light and the dark
// scheme, on the page, a Card and a filled accent, warning and primary Card, straight on the
// surface and one Col deeper:
// - straight on the surface the description has the color of a secondary Text there and the error
//   that of a danger Text (their own colors off a fill, the fill's text color on one), and in a
//   filled Row or a Field given `accent filled`, the text color of that fill; each reads 4.5:1;
// - in a Label, List, ListItem or Caption that paints nothing, filled or outline, in four
//   appearances, straight in the part and one Col deeper, they look as they do straight on the
//   same surface, and read where those do.

/** The description and the error of every Field of FilledFieldMessageFixtures in a scheme
 *  (`<data-msg-field>#description|error`), the reference Texts (`ref:<data-msg-ref>`) and the
 *  elements that paint a fill under a Field (`fill:<data-msg-fill>`, read for their own text
 *  color), each with its color composited over what is drawn under it and its contrast there. */
async function readFieldMessages(page: import('@playwright/test').Page, scheme: string) {
  return page.evaluate((scheme) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    /** what is drawn under `el`, its own background included, but a caption's table (a caption is
     *  drawn outside the table's box) */
    const groundOf = (el: Element): Rgba => {
      const caption = el.closest('caption');
      const chain: Element[] = [];
      for (let n: Element | null = el; n; n = n.parentElement) if (!(caption && n === caption.parentElement)) chain.unshift(n);
      return chain.reduce<Rgba>((under, n) => over(toRgba(getComputedStyle(n).backgroundColor), under), [255, 255, 255, 1]);
    };
    const read = (id: string, el: Element) => {
      const ground = groundOf(el);
      const ink = over(toRgba(getComputedStyle(el).color), ground);
      return { id, ink: ink.slice(0, 3).map(Math.round), contrast: contrast(ink, ground), paints: toRgba(getComputedStyle(el).backgroundColor)[3] > 0 };
    };
    const out: { id: string; ink: number[]; contrast: number; paints: boolean }[] = [];
    for (const field of Array.from(document.querySelectorAll<HTMLElement>(`[data-msg-field^="${scheme}-"]`))) {
      for (const [part, selector] of [['description', '.vane-field-description'], ['error', '.vane-field-error']]) {
        const el = field.querySelector(selector);
        if (el) out.push(read(`${field.dataset.msgField}#${part}`, el));
      }
    }
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-msg-ref^="${scheme}-"]`))) out.push(read(`ref:${el.dataset.msgRef}`, el));
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-msg-fill^="${scheme}-"]`))) out.push(read(`fill:${el.dataset.msgFill}`, el));
    return out;
  }, scheme);
}

test.describe('the messages of a Field in a filled part', () => {
  test.use({ sections: ['FilledFieldMessageFixtures'] });

  for (const scheme of SCHEMES) {
    test(`the description and the error of a Field have the color of a secondary and a danger Text beside them, and the text color of a filled Row or Field they sit in, and read 4.5:1 (${scheme})`, async ({ page }) => {
      const readings = new Map((await readFieldMessages(page, scheme)).map(r => [r.id, r]));
      const problems: string[] = [];
      let compared = 0;
      for (const surface of CONTENT_SURFACES) {
        const where = `${scheme}-${surface}`;
        for (const part of ['description', 'error']) {
          const ref = readings.get(`ref:${where}/${part}`);
          if (!ref) { problems.push(`${where}: no ${part} reference`); continue; }
          for (const depth of ['beside', 'beside-col']) {
            const r = readings.get(`${where}/${depth}#${part}`);
            if (!r) { problems.push(`${where}/${depth}#${part}: not drawn`); continue; }
            compared++;
            if (!near(r.ink, ref.ink, 2)) problems.push(`${r.id}: rgb(${r.ink.join(', ')}), a Text of its appearance beside it rgb(${ref.ink.join(', ')})`);
            if (r.contrast < MIN_TEXT) problems.push(`${r.id}: ${r.contrast}:1`);
          }
          for (const host of ['row-filled-accent', 'self-filled-accent']) {
            const fill = readings.get(`fill:${where}/${host}`);
            const r = readings.get(`${where}/${host}#${part}`);
            if (!fill || !r) { problems.push(`${where}/${host}#${part}: not drawn`); continue; }
            compared++;
            if (!fill.paints) problems.push(`${where}/${host}: paints no fill`);
            if (!near(r.ink, fill.ink, 2)) problems.push(`${r.id}: rgb(${r.ink.join(', ')}), the fill's text rgb(${fill.ink.join(', ')})`);
            if (r.contrast < MIN_TEXT) problems.push(`${r.id}: ${r.contrast}:1 on the fill`);
          }
        }
      }
      // 5 surfaces x 2 messages x (2 depths + 2 fills)
      expect(compared).toBe(CONTENT_SURFACES.length * 2 * 4);
      expect(problems).toEqual([]);
    });

    test(`the description and the error of a Field in a Label, List, ListItem or Caption that paints nothing, filled or outline, look as they do straight on the surface, and read where those do (${scheme})`, async ({ page }) => {
      const readings = new Map((await readFieldMessages(page, scheme)).map(r => [r.id, r]));
      const problems: string[] = [];
      let compared = 0;
      for (const [id, r] of readings) {
        if (!new RegExp(`^${scheme}-[\\w-]+/(${FIELD_PARTS.join('|')})-`).test(id)) continue;
        const [where, rest] = id.split('/');
        const beside = readings.get(`${where}/beside#${rest.split('#')[1]}`);
        if (!beside) { problems.push(`${id}: nothing straight on the surface`); continue; }
        compared++;
        if (!near(r.ink, beside.ink, 2)) problems.push(`${id}: rgb(${r.ink.join(', ')}) at ${r.contrast}:1, straight on the surface rgb(${beside.ink.join(', ')}) at ${beside.contrast}:1`);
        else if (beside.contrast >= MIN_TEXT && r.contrast < MIN_TEXT) problems.push(`${id}: ${r.contrast}:1, straight on the surface ${beside.contrast}:1`);
      }
      // 5 surfaces x (3 parts x 4 appearances + the ListItem with none) x 2 variants x 2 depths x 2 messages
      expect(compared).toBe(CONTENT_SURFACES.length * ((FIELD_PARTS.length - 1) * CONTENT_APPEARANCES.length + 1) * 2 * 2 * 2);
      expect(problems).toEqual([]);
    });
  }
});

// ── A dot on the fill of a filled NavLink or MenuItem ───────────────────────────────────────────
//
// A filled NavLink or MenuItem paints its fill under the pointer, pressed, and while it is the
// current page, selected or open (and in a `glide` Row or Col the pill paints it under the link
// it rests on or moves to); at rest it paints nothing. A dot-only Badge shows its status by the dot
// alone, so it reaches 3:1 against what it sits on (BADGE DOT EDGE): on a fill it draws a 1px edge
// in the fill's text color. A filled NavLink or MenuItem is no layout fill, so a dot on its fill
// drew no edge and kept the edge of the surface around the item: a green dot on the black current
// item 2.21:1, on the accent and the danger fill 1.01 to 1.15:1, a dot of the item's own
// appearance 1.0 to 1.39:1 (the primary item pressed paints the dot's own color), the amber
// warning dot 1.7 to 2.91:1 with its warning edge; in the dark scheme 1.0 to 2.73:1. The same
// mistake one variant over: an outline item paints its tint there, and a filled dot of the item's
// accent or danger appearance read 2.25 to 2.79:1 on the dark tint.
// So, in the light and the dark scheme, on the page, a Card and a filled accent, warning and
// primary Card, for a NavLink and a MenuItem in four appearances (none, accent, danger, warning),
// filled and outline (fixtures/filled-typography-fixtures.tsx, FilledItemDotFixtures):
// - a dot-only Badge (outline success, filled warning, filled of the item's own appearance) shows
//   at 3:1 against what it sits on: the item's fill or tint while it is current, selected, open,
//   under a glide pill, hovered or pressed, and the surface at rest, where a filled item's dots look
//   as an outline item's do;
// - a Badge with a dot and text paints its own surface, so its dot shows at 3:1 on it and its text
//   reads 4.5:1 there (it holds on an item that paints, and is checked so that a fix for the
//   dot-only Badge keeps it);
// - each state is drawn: the item (or the pill) paints under the dots;
// - the label of every item reads 4.5:1 on what it sits on. In a glide Col the pill leaves the
//   current link for a hovered or pressed one, and the current link then paints nothing; a filled
//   one kept its label (and a ghost Badge in it) in its fill's text color on the surface: white on
//   the light page 1:1, on the filled warning Card 1.45:1, the warning item's dark text on the
//   accent Card 2.86:1; in the dark scheme the primary item's dark text on the page 1.1:1, the
//   accent and danger items' white text on the filled primary Card 1.26:1. An outline current link
//   there reads as before.
// A Checkbox or a focus ring inside such an item is not checked: a NavLink is a link and a MenuItem
// a button or link, and a control inside one is nested interactive content.

/** A child of an item of FilledItemDotFixtures (or FilledItemProgressFixtures): its colors
 *  composited over what is drawn under it (`ground`: the item's fill or tint, or the glide pill
 *  under a link, over the surface), the contrast it shows (a dot-only Badge: its dot or its edge
 *  against the ground; a Badge with text: `dot`, its dot on the Badge, and `ink`, its text there;
 *  a Progress: `pairs`, below) and whether the item paints under it. */
type ItemDot = {
  id: string; item: string; child: string; paints: boolean; colors: Record<string, number[]>; ratio: number; ink?: number;
  /** a Progress: its value on its track and on the ground, its track on the ground, and the
   *  strongest edge of 1px or more it draws (an inset shadow) on the ground, 1 for none */
  pairs?: { valueOnTrack: number; valueOnGround: number; trackOnGround: number; edgeOnGround: number };
};

/** What readItemDots reads: the Badges of FilledItemDotFixtures (`dots`), the label of every item
 *  (`labels`), or the Progress bars of FilledItemProgressFixtures (`progress`). */
type ItemRead = 'dots' | 'labels' | 'progress';

async function readItemDots(page: import('@playwright/test').Page, scheme: string, read: ItemRead = 'dots') {
  return page.evaluate(({ scheme, read }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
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
    const rgb = (c: Rgba) => c.slice(0, 3).map(Math.round);
    const COLOR = /(?:rgba?|oklch|oklab|lab|lch|color|hsla?)\([^()]*\)/g;
    /** the colors of the layers of a box-shadow that draw an edge (a spread or an offset of 1px) */
    const edgeColors = (value: string) => value === 'none' ? [] : value.split(/,(?![^()]*\))/).flatMap(layer => {
      const color = layer.match(COLOR)?.[0];
      const [x = 0, y = 0, , spread = 0] = layer.replace(COLOR, '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? [];
      return color && (Math.abs(x) >= 1 || Math.abs(y) >= 1 || spread >= 1) ? [toRgba(color)] : [];
    }).filter(c => c[3] > 0);
    /** the glide pill under a link: the ::before of a link of its Col that paints and is placed on
     *  this link's box (every link's ::before sits on the pill; the one the pill belongs to paints) */
    const pillUnder = (link: HTMLElement): Rgba | null => {
      const col = link.parentElement;
      if (!col?.classList.contains('vane-glide')) return null;
      for (const other of Array.from(col.children)) {
        const s = getComputedStyle(other, '::before');
        if (s.content === 'none' || toRgba(s.backgroundColor)[3] === 0) continue;
        const box = [[s.left, link.offsetLeft], [s.top, link.offsetTop], [s.width, link.offsetWidth], [s.height, link.offsetHeight]] as const;
        if (box.every(([a, b]) => Math.abs(parseFloat(a) - b) <= 1)) return toRgba(s.backgroundColor);
      }
      return null;
    };
    /** what an element paints: its background, or the glide pill under a link that clears its own */
    const paintOf = (n: Element): Rgba => {
      const own = toRgba(getComputedStyle(n).backgroundColor);
      const pill = own[3] === 0 && n instanceof HTMLElement && n.classList.contains('vane-nav-link') ? pillUnder(n) : null;
      return pill ?? own;
    };
    const groundOf = (el: Element): Rgba => {
      const chain: Element[] = [];
      for (let n = el.parentElement; n; n = n.parentElement) chain.unshift(n);
      return chain.reduce<Rgba>((under, n) => over(paintOf(n), under), [255, 255, 255, 1]);
    };
    document.getAnimations().forEach((a) => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); });
    const out: ItemDot[] = [];
    if (read === 'progress') {
      // each Progress: its track over the ground, its value over the track, and its edges (with
      // more contrast an inset shadow, drawn over the track) against the ground around the bar
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(`.vane-progress[data-on-item^="${scheme}-"]`))) {
        const id = el.dataset.onItem!;
        const item = el.closest<HTMLElement>('[data-item]')!;
        const ground = groundOf(el);
        const s = getComputedStyle(el);
        const track = over(toRgba(s.backgroundColor), ground);
        const value = over(toRgba(getComputedStyle(el.querySelector('.vane-progress-fill')!).backgroundColor), track);
        const edges = edgeColors(s.boxShadow).map(c => over(c, track));
        const pairs = {
          valueOnTrack: contrast(value, track),
          valueOnGround: contrast(value, ground),
          trackOnGround: contrast(track, ground),
          edgeOnGround: Math.max(1, ...edges.map(e => contrast(e, ground))),
        };
        out.push({ id, item: item.dataset.item!, child: id.split('#')[1], paints: paintOf(item)[3] > 0, colors: { value: rgb(value), track: rgb(track), ...(edges.length ? { edge: rgb(edges[edges.length - 1]) } : {}), ground: rgb(ground) }, ratio: pairs.valueOnTrack, pairs });
      }
      return out;
    }
    if (read === 'labels') {
      // the label of each item: its text over the item's paint (or the pill under it) on the surface
      for (const item of Array.from(document.querySelectorAll<HTMLElement>(`[data-item^="${scheme}-"]`))) {
        const label = item.querySelector(':scope > .vane-nav-link-label, :scope > .vane-text-run')!;
        const ground = groundOf(label);
        const ink = over(toRgba(getComputedStyle(label).color), ground);
        out.push({ id: `${item.dataset.item}#label`, item: item.dataset.item!, child: 'label', paints: paintOf(item)[3] > 0, colors: { ink: rgb(ink), ground: rgb(ground) }, ratio: contrast(ink, ground) });
      }
      return out;
    }
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-on-item^="${scheme}-"]`))) {
      const id = el.dataset.onItem!;
      const item = el.closest<HTMLElement>('[data-item]')!;
      const child = id.split('#')[1];
      const ground = groundOf(el);
      const s = getComputedStyle(el);
      const base = { id, item: item.dataset.item!, child, paints: paintOf(item)[3] > 0 };
      if (child.startsWith('dot')) {
        const dot = over(toRgba(s.backgroundColor), ground);
        const edges = edgeColors(s.boxShadow).map(c => over(c, ground));
        out.push({ ...base, colors: { dot: rgb(dot), edge: rgb(edges[edges.length - 1] ?? ground), ground: rgb(ground) }, ratio: Math.max(contrast(dot, ground), ...edges.map(e => contrast(e, ground))) });
      } else {
        const badge = over(toRgba(s.backgroundColor), ground);
        const dot = over(toRgba(getComputedStyle(el, '::before').backgroundColor), badge);
        const ink = over(toRgba(s.color), badge);
        out.push({ ...base, colors: { dot: rgb(dot), ink: rgb(ink), badge: rgb(badge), ground: rgb(ground) }, ratio: contrast(dot, badge), ink: contrast(ink, badge) });
      }
    }
    return out;
  }, { scheme, read }) as Promise<ItemDot[]>;
}

/** The dots of `readings` that do not show: a dot-only Badge under 3:1 on what it sits on, a
 *  Badge with text whose dot is under 3:1 on it or whose text is under 4.5:1 there; and an item's
 *  label (`readItemDots(page, scheme, 'labels')`) under 4.5:1 on what it sits on. */
const dotProblems = (readings: ItemDot[], state = '') => readings.flatMap(r => {
  const paint = Object.entries(r.colors).map(([k, c]) => `${k} rgb(${c.join(', ')})`).join(', ');
  if (r.child === 'label') return r.ratio < MIN_TEXT ? [`${r.id}${state}: ${r.ratio}:1 (${paint})`] : [];
  if (r.child.startsWith('dot')) return r.ratio < 3 ? [`${r.id}${state}: ${r.ratio}:1 (${paint})`] : [];
  return [
    ...(r.ratio < 3 ? [`${r.id}${state}: its dot ${r.ratio}:1 on the Badge (${paint})`] : []),
    ...(r.ink! < MIN_TEXT ? [`${r.id}${state}: its text ${r.ink}:1 on the Badge (${paint})`] : []),
  ];
});

/** Items in a scheme: 5 surfaces x 4 appearances x 2 variants x (5 NavLinks + 4 MenuItems). */
const ITEMS = CONTENT_SURFACES.length * CONTENT_APPEARANCES.length * 2 * (ITEM_STATES.navLink.length + ITEM_STATES.menuItem.length);
/** The states of an item, from its id (`<scheme>-<surface>/<kind>-<variant>-<appearance>-<state>`). */
const stateOfItem = (item: string) => item.match(/-(rest|current|selected|open|glide-current|glide-rest)$/)![1];

test.describe('a dot on a filled item', () => {
  test.use({ sections: ['FilledItemDotFixtures'] });

  test.beforeEach(async ({ page }) => {
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  });

  for (const scheme of SCHEMES) {
    test(`a dot-only Badge in a NavLink or MenuItem shows at 3:1 on the fill or tint of a current, selected or open item and under a glide pill, and at rest on the surface, where a filled item's dots look as an outline item's (${scheme})`, async ({ page }) => {
      const readings = await readItemDots(page, scheme);
      expect(readings).toHaveLength(ITEMS * ITEM_DOTS.length);
      const problems = dotProblems(readings);
      // each state that paints is drawn: the item (or the pill) paints under its dots
      for (const r of readings) if (!/rest$/.test(r.item) && !r.paints) problems.push(`${r.id}: the ${stateOfItem(r.item)} item paints nothing under it`);
      // at rest a filled item paints nothing: its dots look as an outline item's
      const byId = new Map(readings.map(r => [r.id, r]));
      let twins = 0;
      for (const r of readings) {
        if (!/-filled-.*rest#/.test(r.id)) continue;
        const twin = byId.get(r.id.replace('-filled-', '-outline-'));
        if (!twin) { problems.push(`${r.id}: no outline item beside it`); continue; }
        twins++;
        if (Object.keys(r.colors).some(k => !near(r.colors[k], twin.colors[k], 2))) problems.push(`${r.id}: ${JSON.stringify(r.colors)}, in the outline item ${JSON.stringify(twin.colors)}`);
      }
      // 5 surfaces x 4 appearances x 3 items at rest x the dots
      expect(twins).toBe(CONTENT_SURFACES.length * CONTENT_APPEARANCES.length * 3 * ITEM_DOTS.length);
      expect(problems).toEqual([]);
    });

    test(`a dot-only Badge in a NavLink or MenuItem shows at 3:1 on the fill or tint it paints hovered and pressed, also in a glide Col where the pill moves to it and leaves the current link (${scheme})`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-item^="${scheme}-"][data-item$="rest"]` });
      expect(nodeIds).toHaveLength(ITEMS / 3);
      const problems: string[] = [];
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
        // the items at rest, now hovered or pressed, and the current link of a glide Col, which
        // the pill leaves for the hovered one
        const readings = (await readItemDots(page, scheme)).filter(r => /(rest|glide-current)$/.test(r.item));
        expect(readings).toHaveLength(ITEMS / 9 * 4 * ITEM_DOTS.length);
        problems.push(...dotProblems(readings, ` ${state}`));
        for (const r of readings) if (/rest$/.test(r.item) && !r.paints) problems.push(`${r.id} ${state}: the item paints nothing under it`);
      }
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
      await cdp.detach();
      expect(problems).toEqual([]);
    });

    test(`the label of a NavLink or MenuItem reads 4.5:1 on what it sits on at rest, current, selected, open, hovered and pressed, and so does the current link of a glide Col while the pill is on a hovered or pressed link (${scheme})`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: `[data-item^="${scheme}-"][data-item$="rest"]` });
      expect(nodeIds).toHaveLength(ITEMS / 3);
      const problems: string[] = [];
      for (const [state, classes] of [['', []], [' hovered', ['hover']], [' pressed', ['hover', 'active']]] as const) {
        await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
        const readings = await readItemDots(page, scheme, 'labels');
        expect(readings).toHaveLength(ITEMS);
        problems.push(...dotProblems(readings, state));
      }
      await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
      await cdp.detach();
      expect(problems).toEqual([]);
    });
  }
});

// ── A Progress on the fill or tint of a NavLink or MenuItem ─────────────────────────────────────
//
// The same family as the dot above. A NavLink or MenuItem is a surface of its own while it paints
// its fill or tint: current, selected or open, under a glide pill, hovered or pressed. A Progress
// shows its value by the fill against its track, so its value stands out from the track by 3:1 and
// from what is drawn around the bar by 3:1, where the value meets the start of the bar (CLAUDE.md:
// on a filled surface the value takes the fill's text color on a tint of it; "Progress on every
// surface" in checked-toggle-contrast.spec.ts checks it on the page, a Card and every fill). With
// more contrast the track draws a 1px edge (in the fill's text color on a fill), so the track stands
// out from its surface by 3:1, by its own color or by that edge (MORE CONTRAST). An item that paints
// is the surface under a Progress in it, so the same holds against the item's paint. A Progress in
// an item that paints kept the colors of the surface around the item: its accent value on the
// accent current item, a value of the item's own appearance on its fill (1.0 to 2.9:1), and on a
// filled Card the Card's text color as value and track on the item's fill (1.0 to 2.2:1 on the
// track); with more contrast its edge read 1.1 to 2.9:1 on a filled item and 2.4 to 2.6:1
// on the dark tint of an outline or ghost item on a dark Card. The track itself is not held to 3:1
// on its surface without more contrast, on an item or anywhere else.
// So, in the light and the dark scheme, on the page, a Card and a filled accent, warning and
// primary Card, for a NavLink and a MenuItem in four appearances (none, accent, danger, warning),
// filled, outline and ghost (fixtures/filled-typography-fixtures.tsx, FilledItemProgressFixtures),
// for a Progress at 60 with its default accent value, a warning one, one in the item's own
// appearance, and the default one a wrapper deeper (in a Row inside the item):
// - the value shows at 3:1 on its track and on what it sits on: the item's fill or tint while it is
//   current, selected, open, under a glide pill (where it rests, and where the pointer or keyboard
//   focus moves it), hovered or pressed, and the surface at rest, where a filled item's Progress
//   looks as an outline item's;
// - each state that paints is drawn: the item (or the pill) paints under the Progress (a ghost item
//   that is the current page shows it by its weight alone and paints nothing);
// - the Progress in a Row inside the item looks as the one straight in it;
// - with more contrast the value shows at 3:1 on its track and on what it sits on, and the track at
//   3:1 on what it sits on by its own color or by its edge, in every state.

/** Items in a scheme of FilledItemProgressFixtures: 5 surfaces x 4 appearances x 3 variants x (5
 *  NavLinks + 4 MenuItems). */
const PROGRESS_ITEMS = CONTENT_SURFACES.length * CONTENT_APPEARANCES.length * ITEM_PROGRESS_VARIANTS.length * (ITEM_STATES.navLink.length + ITEM_STATES.menuItem.length);

/** Whether an item paints under what it holds in its state, untouched: every state but rest (and
 *  the link at rest in a glide Col), and but the current page of a ghost item, which shows it by its
 *  weight alone (also in a glide Col, where the pill has no tint for it). */
const paintsUntouched = (item: string) => !/rest$/.test(item) && !/-ghost-[^/]*-(current|glide-current)$/.test(item);

/** The Progress bars of `readings` that do not show: the value under 3:1 on its track or on what
 *  the bar sits on, and with `moreContrast` the track under 3:1 there by its own color and by its
 *  edge. */
const progressProblems = (readings: ItemDot[], state = '', moreContrast = false) => readings.flatMap(r => {
  const p = r.pairs!;
  const paint = Object.entries(r.colors).map(([k, c]) => `${k} rgb(${c.join(', ')})`).join(', ');
  const on = r.paints ? 'what the item paints under it' : 'the surface it sits on';
  return [
    ...(p.valueOnTrack < 3 ? [`${r.id}${state}: its value ${p.valueOnTrack}:1 on its track (${paint})`] : []),
    ...(p.valueOnGround < 3 ? [`${r.id}${state}: its value ${p.valueOnGround}:1 on ${on} (${paint})`] : []),
    ...(moreContrast && Math.max(p.trackOnGround, p.edgeOnGround) < 3 ? [`${r.id}${state}: its track ${p.trackOnGround}:1 and its edge ${p.edgeOnGround}:1 on ${on} (${paint})`] : []),
  ];
});

/** The Progress in a Row inside an item that does not look as the one straight in the same item. */
const nestedProblems = (readings: ItemDot[], state = '') => {
  const byId = new Map(readings.map(r => [r.id, r]));
  const problems: string[] = [];
  let compared = 0;
  for (const r of readings) {
    if (r.child !== 'progress-row') continue;
    const direct = byId.get(r.id.replace('#progress-row', '#progress'));
    if (!direct) { problems.push(`${r.id}: no Progress straight in the item`); continue; }
    compared++;
    const keys = new Set([...Object.keys(r.colors), ...Object.keys(direct.colors)]);
    if ([...keys].some(k => !r.colors[k] || !direct.colors[k] || !near(r.colors[k], direct.colors[k], 2))) problems.push(`${r.id}${state}: ${JSON.stringify(r.colors)}, straight in the item ${JSON.stringify(direct.colors)}`);
  }
  return { problems, compared };
};

/** The items `selector` names (by default those at rest of a scheme: the NavLink and MenuItem at
 *  rest and the link at rest in a glide Col): how many, `force` to put pseudo-classes (hover,
 *  active, focus-visible) on them, and `done` to take them off. */
async function forceOnRestItems(page: import('@playwright/test').Page, scheme: string, selector = `[data-item^="${scheme}-"][data-item$="rest"]`) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
  const force = (classes: readonly string[]) => Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
  return { count: nodeIds.length, force, done: async () => { await force([]); await cdp.detach(); } };
}

test.describe('a Progress on a filled item', () => {
  test.use({ sections: ['FilledItemProgressFixtures'] });

  test.beforeEach(async ({ page }) => {
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  });

  for (const scheme of SCHEMES) {
    test(`a Progress in a NavLink or MenuItem shows its value at 3:1 on its track and on the fill or tint of a current, selected or open item and under a glide pill, and on the surface at rest, where a filled item's Progress looks as an outline item's, also a Row deeper (${scheme})`, async ({ page }) => {
      const readings = await readItemDots(page, scheme, 'progress');
      expect(readings).toHaveLength(PROGRESS_ITEMS * ITEM_PROGRESS.length);
      const problems = progressProblems(readings);
      // each state that paints is drawn: the item (or the pill) paints under the Progress
      for (const r of readings) if (paintsUntouched(r.item) && !r.paints) problems.push(`${r.id}: the ${stateOfItem(r.item)} item paints nothing under it`);
      // at rest a filled item paints nothing: its Progress looks as an outline item's
      const byId = new Map(readings.map(r => [r.id, r]));
      let twins = 0;
      for (const r of readings) {
        if (!/-filled-.*rest#/.test(r.id)) continue;
        const twin = byId.get(r.id.replace('-filled-', '-outline-'));
        if (!twin) { problems.push(`${r.id}: no outline item beside it`); continue; }
        twins++;
        const keys = new Set([...Object.keys(r.colors), ...Object.keys(twin.colors)]);
        if ([...keys].some(k => !r.colors[k] || !twin.colors[k] || !near(r.colors[k], twin.colors[k], 2))) problems.push(`${r.id}: ${JSON.stringify(r.colors)}, in the outline item ${JSON.stringify(twin.colors)}`);
      }
      // 5 surfaces x 4 appearances x 3 items at rest x the bars
      expect(twins).toBe(CONTENT_SURFACES.length * CONTENT_APPEARANCES.length * 3 * ITEM_PROGRESS.length);
      const nested = nestedProblems(readings);
      expect(nested.compared).toBe(PROGRESS_ITEMS);
      problems.push(...nested.problems);
      expect(problems).toEqual([]);
    });

    test(`a Progress in a NavLink or MenuItem shows its value at 3:1 on its track and on the fill or tint the item paints hovered and pressed, also in a glide Col where the pill moves to it under the pointer or keyboard focus and leaves the current link, and a Row deeper (${scheme})`, async ({ page }) => {
      test.slow(); // three reads of every bar of the scheme: hovered, pressed, and with keyboard focus in a glide Col
      const rest = await forceOnRestItems(page, scheme);
      expect(rest.count).toBe(PROGRESS_ITEMS / 3);
      const problems: string[] = [];
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await rest.force(classes);
        // the items at rest, now hovered or pressed, and the current link of a glide Col, which
        // the pill leaves for the hovered one
        const readings = (await readItemDots(page, scheme, 'progress')).filter(r => /(rest|glide-current)$/.test(r.item));
        expect(readings).toHaveLength(PROGRESS_ITEMS / 9 * 4 * ITEM_PROGRESS.length);
        problems.push(...progressProblems(readings, ` ${state}`));
        problems.push(...nestedProblems(readings, ` ${state}`).problems);
        for (const r of readings) if (/rest$/.test(r.item) && !r.paints) problems.push(`${r.id} ${state}: the item paints nothing under it`);
      }
      await rest.done();
      // keyboard focus on the link at rest of a glide Col moves the pill to it, as the pointer does
      const focused = await forceOnRestItems(page, scheme, `[data-item^="${scheme}-"][data-item$="glide-rest"]`);
      expect(focused.count).toBe(PROGRESS_ITEMS / 9);
      await focused.force(['focus', 'focus-visible']);
      const readings = (await readItemDots(page, scheme, 'progress')).filter(r => /glide-(rest|current)$/.test(r.item));
      expect(readings).toHaveLength(PROGRESS_ITEMS / 9 * 2 * ITEM_PROGRESS.length);
      problems.push(...progressProblems(readings, ' with keyboard focus'));
      for (const r of readings) if (/rest$/.test(r.item) && !r.paints) problems.push(`${r.id} with keyboard focus: the pill paints nothing under it`);
      await focused.done();
      expect(problems).toEqual([]);
    });

    test(`with more contrast a Progress in a NavLink or MenuItem shows its value at 3:1 on its track and on what it sits on, and its track at 3:1 on what it sits on by its own color or its edge, at rest, current, selected, open, under a glide pill, hovered and pressed (${scheme})`, async ({ page }) => {
      test.slow(); // three reads of every bar of the scheme: untouched, hovered and pressed
      await page.emulateMedia({ contrast: 'more' });
      const readings = await readItemDots(page, scheme, 'progress');
      expect(readings).toHaveLength(PROGRESS_ITEMS * ITEM_PROGRESS.length);
      // the edge is there to be read: every bar draws one with more contrast
      const problems = [...progressProblems(readings, '', true), ...readings.filter(r => !r.colors.edge).map(r => `${r.id}: no edge with more contrast`)];
      const rest = await forceOnRestItems(page, scheme);
      for (const [state, classes] of [['hovered', ['hover']], ['pressed', ['hover', 'active']]] as const) {
        await rest.force(classes);
        const readings = (await readItemDots(page, scheme, 'progress')).filter(r => /(rest|glide-current)$/.test(r.item));
        expect(readings).toHaveLength(PROGRESS_ITEMS / 9 * 4 * ITEM_PROGRESS.length);
        problems.push(...progressProblems(readings, ` ${state}`, true));
      }
      await rest.done();
      expect(problems).toEqual([]);
    });
  }
});
