import type { CDPSession } from '@playwright/test';
import { test, expect, type Page } from './base';
import { contrast, distance, hue, oklab, simulate, type Rgba } from './color-vision';

// The outline Alert, the default variant, on a tint of its own (fixtures: AlertTintFixtures,
// AlertPartFixtures and AlertMarkFixtures in e2e/fixtures/alert-fixtures.tsx; each describe names
// the one it reads).
// An Alert with a Card's surface, border and corner read as one more Card, so an outline Alert
// paints a surface of its own:
//
// - a status appearance paints its tint in the light scheme, and in the dark one a mix (OKLab) of 40%
//   of that tint and 60% of the raised surface, so that its own outline Button, Badge and Chip,
//   which paint the full tint there, still show on it, and so do a focused field and a toggle;
// - the neutral appearances share a light gray, mixed the same way in the dark scheme;
// - the components that paint that same gray as their surface take one step more on every Alert, in
//   light: on the accent tint, as light as the gray, they were gone too;
// - what shows a state by its fill alone (a checked toggle, a dot) keeps 3:1 on the dark tints.
//
// The corner is tighter than a Card's in every variant: a filled Alert next to an outline one has
// the same corner. A filled and a ghost Alert keep everything else they had.
//
// What is read is what is painted: the background of a part over every background around it, its
// text over that paint, its border and its inset ring, in floating point as the colors resolve.
// The references are the page's own: the Card of an appearance paints its full tint, a primary
// Card the raised surface. Limits are what a reader needs (4.5:1 text, 3:1 icons, surfaces that
// can be told apart), never a ratio measured on one build.

// ── what the fixture holds ──────────────────────────────────────────────────────────────────────

const STATUS = ['accent', 'success', 'danger', 'warning', 'info'] as const;
const NEUTRAL = ['primary', 'secondary', 'tertiary'] as const;
const APPEARANCES = [...NEUTRAL, ...STATUS] as const;
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const REGIONS = { light: 'the light page', card: 'a light Card', dark: 'the dark page', raised: 'a dark Card' } as const;
type Region = keyof typeof REGIONS;
type Scheme = 'light' | 'dark';
const REGION_IDS = Object.keys(REGIONS) as Region[];
const schemeOf = (region: string): Scheme => (region === 'light' || region === 'card' ? 'light' : 'dark');
const isNeutral = (appearance: string) => (NEUTRAL as readonly string[]).includes(appearance);

/** The components that paint the tertiary gray as their own surface, and those of them that take a
 *  pointer. A SegmentedControl's segment has no surface: it steps from the track under it. */
const GRAY_PARTS = ['button', 'iconButton', 'badge', 'chip', 'badgeLink', 'chipLink', 'avatar', 'code', 'kbd', 'segmented', 'segmentedAccent'] as const;
const PRESSABLE = ['button', 'iconButton', 'badgeLink', 'chipLink', 'segment'] as const;
/** The parts that show a text of their own (a SegmentedControl's is in its segments). */
const GRAY_TEXTS = [...GRAY_PARTS.filter(part => !part.startsWith('segmented')), 'segment'];
/** The gray parts on a neutral Alert: directly, one and two wrappers deeper, in a ghost Card (which
 *  paints nothing), and with the Alert itself on another surface. */
const ON_NEUTRAL = ['gray-primary', 'gray-secondary', 'gray-tertiary', 'gray-nested', 'gray-deep', 'gray-ghostCard', 'gray-inDanger', 'gray-inFill'] as const;
/** The gray parts on every outline Alert: those, and the status Alerts. */
const ON_ALERTS = [...ON_NEUTRAL, ...STATUS.map(a => `gray-${a}`)];
/** What paints nothing at rest and steps from the surface under it: ghost Buttons (primary, and in
 *  the Alert's appearance), a ghost IconButton, a NavLink, a ModalCloseButton (primary, its default,
 *  amber, in the Alert's appearance and ghost) and the segments of a ghost SegmentedControl (the
 *  default one and an amber one), and on the Alert itself a MenuItem and a Breadcrumb link too. */
const CLOSES = ['close', 'closePrimary', 'closeWarning', 'closeOwn', 'closeGhost'] as const;
const GHOST_SEGMENTS = ['ghostSegment', 'warningSegment'] as const;
const FOLLOWERS = ['ghost', 'ghostOwn', 'ghostIcon', 'navLink', ...CLOSES, ...GHOST_SEGMENTS] as const;
const FOLLOWERS_ON_ALERT = [...FOLLOWERS, 'menuItem', 'crumb'] as const;
/** The toggles, which show where they are by an edge when they are off. */
const TOGGLES = ['checkbox', 'radio', 'switch'];
/** What shows a state by its fill alone, and the colors it takes there: the gray and the statuses,
 *  but the amber one, which has an edge of its own. */
const MARKS = [...TOGGLES, 'dot'];
const MARK_COLORS = ['secondary', 'accent', 'success', 'danger', 'info'] as const;
/** The surfaces inside an Alert that start over. */
const SURFACES = ['card', 'dangerCard', 'filledCard', 'successFilledCard', 'section', 'accordion', 'infoAlert'] as const;

/** The parts of an Alert with a message. */
const MESSAGE_PARTS = ['alert', 'icon', 'title', 'description', 'link', 'button', 'iconButton', 'badge', 'chip'] as const;
/** The seeds of seed-colors.spec.ts. */
const SEEDS = ['#7c3aed', '#facc15', 'teal', '#3b82f6', '#ef4444', '#10b981', '#757575', '#777777', 'oklch(0.62 0.2 30)', '#0f172a', '#f8fafc', 'hotpink', '#478417'];

// ── limits ──────────────────────────────────────────────────────────────────────────────────────

const TEXT = 4.5;
const GRAPHIC = 3;
/** The least OKLab distance (times 100, as in color-vision.ts, where 1 is about what a reader
 *  notices side by side) at which two surfaces count as told apart. */
const APART = 1.8;
/** Two reads of one color: rounding only. */
const SAME = 0.3;
/** How far a hue may turn, in degrees, and still read as the color of the status. */
const SAME_HUE = 15;
/** The hover and pressed steps in OKLCH lightness, as in b-hover.spec.ts. */
const STEP = { light: { hover: 0.045, pressed: 0.08 }, dark: { hover: 0.08, pressed: 0.14 } } as const;
const STEP_TOLERANCE = 0.006;
/** These take at least that step: a ModalCloseButton in a status color shows a tint of it under the
 *  pointer, further from the surface than a gray step. */
const AT_LEAST_THE_STEP = ['closeWarning', 'closeOwn'];

// ── reading the page ────────────────────────────────────────────────────────────────────────────

type Lab = [number, number, number];
type Read = {
  /** What shows in the part: its background over every background around it. */
  paint: Rgba;
  /** The same paint in OKLab, as computed: a tint outside sRGB is not clipped yet. */
  surface: Lab;
  /** What shows around it. */
  under: Rgba;
  /** Whether the part paints a background of its own. */
  painted: boolean;
  /** Its text (or icon) over its paint. */
  ink: Rgba;
  /** Its border and its inset ring over its paint, or null without one. */
  border: Rgba | null;
  ring: Rgba | null;
  /** Its corner radius in px. */
  radius: number;
  /** The line a placeholder draws through its text. */
  strike: Rgba;
  /** The check, the dot or the knob of a checked toggle over its paint, or null without one. */
  mark: Rgba | null;
  /** The halo of a focused field over what is around it, or null without one. */
  halo: Rgba | null;
};
type Reads = Record<string, Read>;

/** Runs in the page: every `data-at` part under `scope` whose key matches `keys`, by its key. */
function readParts({ scope, keys }: { scope: string; keys: string }): Reads {
  const wanted = new RegExp(keys);
  const probe = document.createElement('span');
  document.body.appendChild(probe);
  const cache = new Map<string, number[]>();
  // sRGB as floating-point bytes with an alpha of 0..255, as color-vision.ts takes them
  const toRgba = (color: string) => {
    let hit = cache.get(color);
    if (!hit) {
      probe.style.color = '';
      probe.style.color = `color(from ${color} srgb r g b / alpha)`;
      const m = getComputedStyle(probe).color.match(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)/);
      if (!m) throw new Error(`cannot read ${color} (${getComputedStyle(probe).color})`);
      hit = [m[1], m[2], m[3], m[4] ?? '1'].map(v => Math.min(1, Math.max(0, Number(v))) * 255);
      cache.set(color, hit);
    }
    return hit.slice();
  };
  const toLab = (color: string) => {
    probe.style.color = '';
    probe.style.color = `oklab(from ${color} l a b / 1)`;
    const m = getComputedStyle(probe).color.match(/oklab\(([-\d.e]+) ([-\d.e]+) ([-\d.e]+)/);
    if (!m) throw new Error(`cannot read ${color} (${getComputedStyle(probe).color})`);
    return [Number(m[1]), Number(m[2]), Number(m[3])] as [number, number, number];
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => (top[i] * top[3] + under[i] * (255 - top[3])) / 255).concat(255);
  const paintAt = (el: Element | null) => {
    const layers: number[][] = [];
    for (let at = el; at; at = at.parentElement) {
      const bg = toRgba(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 255) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 255]);
  };
  const out: Reads = {};
  for (const el of Array.from(document.querySelectorAll(`${scope} [data-at]`))) {
    const key = el.getAttribute('data-at')!;
    if (!wanted.test(key)) continue;
    // a segment is painted by its label, a table row by its cells
    let box: Element = el;
    if (/segment$/i.test(key)) box = el.closest('label') ?? el;
    if (key.endsWith('/row')) box = el.querySelector('td') ?? el;
    const style = getComputedStyle(box);
    const own = toRgba(style.backgroundColor);
    const paint = paintAt(box);
    const under = paintAt(box.parentElement);
    // the crisp lines of the box-shadow: one drawn inside the box (a ring) and one outside (a halo)
    const lines = style.boxShadow.split(/,(?![^(]*\))/).map(s => s.trim()).filter(s => /0px 0px 0px (?!0px)[\d.]+px/.test(s));
    const line = (inside: boolean, on: number[]) => {
      const found = lines.find(s => /\binset\b/.test(s) === inside);
      return found ? over(toRgba(found.replace(/\binset\b/, '').replace(/(?:-?[\d.]+px\s*)+$/, '').trim()), on) : null;
    };
    // the marks of a toggle are the spans next to its input: the one that shows is its state
    const sign = el.matches('input[type="checkbox"], input[type="radio"]')
      ? Array.from(el.parentElement!.querySelectorAll(':scope > span')).find(span => getComputedStyle(span).visibility === 'visible') : undefined;
    const signStyle = sign && getComputedStyle(sign);
    out[key] = {
      surface: toLab(own[3] >= 255 ? style.backgroundColor : `rgb(${paint.slice(0, 3).join(' ')})`),
      paint,
      under,
      painted: own[3] > 0,
      ink: over(toRgba(style.color), paint),
      border: parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== 'none' ? over(toRgba(style.borderTopColor), paint) : null,
      ring: line(true, paint),
      radius: parseFloat(style.borderTopLeftRadius),
      strike: over(toRgba(style.textDecorationColor), paint),
      mark: signStyle ? over(toRgba(sign!.classList.contains('vane-switch-thumb') ? signStyle.backgroundColor : signStyle.color), paint) : null,
      halo: line(false, under),
    };
  }
  probe.remove();
  return out;
}

const STILL = '*, ::before, ::after { transition: none !important; animation: none !important; }';

/** Opens the fixture with transitions off. */
async function open(page: Page, testPage: string) {
  await page.goto(testPage);
  await page.waitForSelector('[data-at="raised/region/card"]');
  await page.addStyleTag({ content: STILL });
}
/** Serves the page its stylesheets as a browser without relative colors reads them: every
 *  `oklch(from ...)` and the like becomes a function no browser knows, so the conditions that ask for
 *  one are false and a declaration that uses one without asking is dropped. Call it before `open`. */
async function withoutRelativeColors(page: Page): Promise<{ count: number }> {
  const seen = { count: 0 };
  await page.route('**/*.css', async route => {
    const response = await route.fetch();
    const css = await response.text();
    const plain = css.replace(/\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*from\s/gi, '$1(no-from ');
    if (plain !== css) seen.count++;
    await route.fulfill({ response, body: plain });
  });
  return seen;
}
/** Reads the parts of one region, or of all, whose keys match `keys` (all by default). */
const read = (page: Page, region?: string, keys = ''): Promise<Reads> => page.evaluate(readParts, { scope: region ? `[data-at-region="${region}"]` : '', keys });

/** Reads the parts whose keys match `keys` in each of the states (pseudo-classes), which are forced
 *  with the DevTools protocol (this spec runs in Chromium only) on each of them whose key ends in one
 *  of `parts`, and on the label around a segment. */
async function readForced(page: Page, parts: readonly string[], keys: string, states: string[][]): Promise<Reads[]> {
  await page.evaluate(({ parts, keys }) => {
    const wanted = new RegExp(keys);
    for (const el of Array.from(document.querySelectorAll('[data-at]'))) {
      const key = el.getAttribute('data-at')!;
      if (!wanted.test(key) || !parts.includes(key.split('/')[2])) continue;
      el.setAttribute('data-at-point', '');
      if (el.matches('input')) el.closest('label')?.setAttribute('data-at-point', '');
    }
  }, { parts: [...parts], keys });
  const cdp: CDPSession = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-at-point]' });
  const force = (forcedPseudoClasses: string[]) => Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses })));
  const reads: Reads[] = [];
  for (const state of states) {
    await force(state);
    reads.push(await read(page, undefined, keys));
  }
  await force([]);
  await cdp.detach();
  return reads;
}
/** Reads parts at rest, hovered and pressed. */
async function readStates(page: Page, parts: readonly string[], keys: string): Promise<{ rest: Reads; hover: Reads; pressed: Reads }> {
  const [rest, hover, pressed] = await readForced(page, parts, keys, [[], ['hover'], ['hover', 'active']]);
  return { rest, hover, pressed };
}

// ── comparing colors ────────────────────────────────────────────────────────────────────────────

const lab = (c: Rgba): Lab => oklab(simulate(c, 'none'));
const labDistance = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 100;
/** The color a part of `share` from one color to another (OKLab). */
const mix = (a: Lab, b: Lab, share: number) => a.map((v, i) => v + (b[i] - v) * share) as Lab;
const hex = (c: Rgba | null) => (c ? '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : 'none');
const f = (n: number) => n.toFixed(2);

/** The surface an outline Alert paints, from what the region's Cards paint: the full tint (the Card
 *  of the appearance; the tertiary one is the neutral gray) in light, 60% of the way to the raised
 *  surface (the primary Card) in dark. */
function surfaceOf(reads: Reads, region: string, appearance: string): Lab {
  const tint = reads[`${region}/${isNeutral(appearance) ? 'tertiary' : appearance}-card/card`].surface;
  return schemeOf(region) === 'light' ? tint : mix(tint, reads[`${region}/primary-card/card`].surface, 0.6);
}
/** What an Alert paints when that is not `want`, or nothing. */
function offSurface(label: string, alert: Read, want: Lab): string[] {
  const d = labDistance(alert.surface, want);
  return alert.painted && d <= SAME ? [] : [`${label}: paints ${hex(alert.paint)} (L ${alert.surface[0].toFixed(3)}), ${f(d)} off its surface (L ${want[0].toFixed(3)})`];
}

/** The variants of an Alert whose corner is not the outline Alert's, or not tighter than that of a
 *  Card of the same size. */
function corners(label: string, { card, ...alerts }: Record<'outline' | 'filled' | 'ghost' | 'card', Read>): string[] {
  return Object.entries(alerts).flatMap(([variant, { radius }]) => [
    ...(radius === alerts.outline.radius ? [] : [`${label} ${variant}: corner ${radius}px, the outline Alert's is ${alerts.outline.radius}px`]),
    ...(radius < card.radius ? [] : [`${label} ${variant}: corner ${radius}px, a Card's is ${card.radius}px`]),
  ]);
}

/** What differs between two parts: their surface, text, border, ring or mark. */
function differences(a: Read, b: Read): string[] {
  return (['paint', 'ink', 'border', 'ring', 'mark'] as const).flatMap(what => {
    const [x, y] = [a[what], b[what]];
    if (!x && !y) return [];
    return x && y && distance(x, y) <= SAME ? [] : [`${what} ${hex(x)}, not ${hex(y)}`];
  });
}

/** The parts of a gray set that do not look like their counterparts in another set. */
const unlike = (reads: Reads, set: string, reference: string, parts: readonly string[] = GRAY_PARTS) =>
  parts.flatMap(part => differences(reads[`${set}/${part}`], reads[`${reference}/${part}`]).map(d => `${set}/${part}: ${d} as in ${reference}`));

/** Where the ghost SegmentedControls of a set, under the pointer, are not gray, or not the same gray:
 *  a segment that is not selected steps in gray whatever the control's appearance. */
const tintedSegments = (reads: Reads, set: string) => [
  ...GHOST_SEGMENTS.filter(part => hue(reads[`${set}/${part}`].paint) !== null).map(part => `${set}/${part}: ${hex(reads[`${set}/${part}`].paint)} is not gray`),
  ...differences(reads[`${set}/warningSegment`], reads[`${set}/ghostSegment`]).map(d => `${set}/warningSegment: ${d} as in the default control`),
];

/** Texts under 4.5:1 and icons under 3:1 in the Alerts of a region. */
function faintTexts(reads: Reads, region: string, appearances: readonly string[]): string[] {
  return appearances.flatMap(a => {
    const texts: [string, number][] = [
      [`${a}-message/title`, TEXT], [`${a}-message/description`, TEXT], [`${a}-message/link`, TEXT],
      [`${a}-message/icon`, GRAPHIC], [`${a}-plain/alert`, TEXT], [`${a}-tertiary/text`, TEXT],
    ];
    return texts.flatMap(([key, limit]) => {
      const part = reads[`${region}/${key}`];
      const r = contrast(part.ink, part.paint);
      return r >= limit ? [] : [`${region}/${key}: ${f(r)}:1 (${hex(part.ink)} on ${hex(part.paint)}), wants ${limit}:1`];
    });
  });
}

/** The controls and labels of an Alert's own appearance that melt into it. */
function lostControls(reads: Reads, region: string, appearances: readonly string[]): string[] {
  return appearances.flatMap(a => ['button', 'iconButton', 'badge', 'chip'].flatMap(part => {
    const [control, alert] = [reads[`${region}/${a}-message/${part}`], reads[`${region}/${a}-message/alert`]];
    const d = distance(control.paint, alert.paint);
    return d >= APART ? [] : [`${region}/${a} ${part}: ${hex(control.paint)} on ${hex(alert.paint)} (distance ${f(d)})`];
  }));
}

/** The degrees between two hues. */
const turn = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** How far the edge of a field, a toggle or a dot stands out: the better of its line and its fill,
 *  against what is around it. */
const edge = (part: Read) => Math.max(contrast(part.paint, part.under), ...[part.border, part.ring].map(line => (line ? contrast(line, part.under) : 1)));

/** The border of an outline Alert, and the ring of one with an inset ring instead, where they are
 *  under 3:1 against what is around the Alert. */
function faintEdges(reads: Reads, region: string, a: string): string[] {
  return ([['border', reads[`${region}/${a}-message/alert`]], ['ring', reads[`${region}/${a}-ring/alert`]]] as const).flatMap(([line, alert]) => {
    const r = contrast(alert[line]!, alert.under);
    return r >= GRAPHIC ? [] : [`${region}/${a}: ${line} ${f(r)}:1 (${hex(alert[line])} on ${hex(alert.under)}), wants ${GRAPHIC}:1`];
  });
}

/** Seeds the statuses, each with the color given for it. */
const seedStatuses = (page: Page, seedOf: (status: string, index: number) => string) => page.evaluate(seeds => {
  for (const [a, seed] of seeds) document.documentElement.style.setProperty(`--seed-${a}`, seed);
}, STATUS.map((a, i) => [a, seedOf(a, i)]));

test.describe('the outline Alert', () => {
  test.use({ sections: ['AlertTintFixtures'] });

  // ── the surface ─────────────────────────────────────────────────────────────────────────────────

  test('a status Alert paints its tint in light, and 40% of it on the raised surface in dark', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => STATUS.flatMap(a => ['message', 'plain'].flatMap(set =>
      offSurface(`${region}/${a}-${set}`, reads[`${region}/${a}-${set}/alert`], surfaceOf(reads, region, a)))));
    expect(wrong).toEqual([]);
  });

  test('the neutral Alerts share the light gray, and 40% of it on the raised surface in dark', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => NEUTRAL.flatMap(a =>
      offSurface(`${region}/${a}`, reads[`${region}/${a}-message/alert`], surfaceOf(reads, region, a))));
    expect(wrong).toEqual([]);
  });

  // The complaint this fixes: an Alert next to a Card, or in one, read as a second Card.
  test('an Alert is told apart from an outline Card and from the surface it sits on', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const alike = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const alert = reads[`${region}/${a}-message/alert`];
      const card = reads[`${region}/primary-card/card`];
      return [
        ...(distance(alert.paint, card.paint) >= APART ? [] : [`${region}/${a}: ${hex(alert.paint)} next to a Card in ${hex(card.paint)}`]),
        ...(distance(alert.paint, alert.under) >= APART ? [] : [`${region}/${a}: ${hex(alert.paint)} on ${REGIONS[region]} in ${hex(alert.under)}`]),
        ...(alert.radius < card.radius ? [] : [`${region}/${a}: corner ${alert.radius}px, a Card's is ${card.radius}px`]),
      ];
    }));
    expect(alike).toEqual([]);
  });

  test('the border and the inset ring take the color of the status, or the neutral border color', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      // every neutral Alert draws the primary Card's border, as before the tint
      const card = reads[`${region}/${isNeutral(a) ? 'primary' : a}-card/card`];
      const at = (set: string) => reads[`${region}/${a}-${set}/alert`];
      return [
        ...(['message', 'plain'] as const).flatMap(set => (at(set).border && distance(at(set).border!, card.border!) <= SAME
          ? [] : [`${region}/${a}-${set}: border ${hex(at(set).border)}, not ${hex(card.border)}`])),
        ...(at('ring').ring && distance(at('ring').ring!, card.border!) <= SAME
          ? [] : [`${region}/${a}: inset ring ${hex(at('ring').ring)}, not ${hex(card.border)}`]),
      ];
    }));
    expect(wrong).toEqual([]);
  });

  test('noBorder and insetRing keep the tint, noBorder without a line', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const at = (set: string) => reads[`${region}/${a}-${set}/alert`];
      return [
        ...(at('noBorder').border === null ? [] : [`${region}/${a} noBorder draws ${hex(at('noBorder').border)}`]),
        ...['noBorder', 'ring'].flatMap(set => offSurface(`${region}/${a} ${set}`, at(set), surfaceOf(reads, region, a))),
      ];
    }));
    expect(wrong).toEqual([]);
  });

  // Regression guard for the surface, the text and the border: the tint is the outline Alert's alone.
  // The corner is every Alert's: a filled Alert next to an outline one must not have another corner.
  test('a filled Alert keeps the colors of a filled Card and a ghost one paints nothing, with the corner of an outline Alert', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const at = (key: string) => reads[`${region}/${a}-${key}`];
      return [
        ...differences(at('filled/alert'), at('cardFilled/card')).map(d => `${region}/${a} filled: ${d}`),
        ...(at('ghost/alert').painted ? [`${region}/${a} ghost paints ${hex(at('ghost/alert').paint)}`] : []),
        ...corners(`${region}/${a}`, { outline: at('message/alert'), filled: at('filled/alert'), ghost: at('ghost/alert'), card: at('cardFilled/card') }),
      ];
    }));
    expect(wrong).toEqual([]);
  });

  test('at every size the three variants share one corner, tighter than a Card\'s', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page, 'light', '/corner-');
    expect(SIZES.flatMap(size => {
      const at = (key: string) => reads[`light/corner-${size}/${key}`];
      return corners(size, { outline: at('outline'), filled: at('filled'), ghost: at('ghost'), card: at('card') });
    })).toEqual([]);
  });

  // ── what sits on it ─────────────────────────────────────────────────────────────────────────────

  // Regression guard: the texts keep the colors they had on the neutral strip.
  test('every text reads at 4.5:1 and the icon at 3:1, in the colors they had', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => {
      const ink = (key: string) => reads[`${region}/${key}`].ink;
      const secondary = ink('primary-message/description');
      return [
        ...faintTexts(reads, region, APPEARANCES),
        ...STATUS.flatMap(a => [
          // the icon and the title share the status color, the text after the title does not
          ...(distance(ink(`${a}-message/icon`), ink(`${a}-message/title`)) <= SAME ? [] : [`${region}/${a}: the icon is ${hex(ink(`${a}-message/icon`))}, the title ${hex(ink(`${a}-message/title`))}`]),
          ...(distance(ink(`${a}-message/title`), ink('primary-message/title')) > 3 ? [] : [`${region}/${a}: the title is as gray as a neutral one`]),
          ...(distance(ink(`${a}-message/description`), secondary) <= SAME ? [] : [`${region}/${a}: the description is ${hex(ink(`${a}-message/description`))}, not ${hex(secondary)}`]),
        ]),
        // a plain message takes the color of a title
        ...APPEARANCES.filter(a => distance(ink(`${a}-plain/alert`), ink(`${a}-message/title`)) > SAME).map(a => `${region}/${a}: a plain message is ${hex(ink(`${a}-plain/alert`))}, a title ${hex(ink(`${a}-message/title`))}`),
      ];
    });
    expect(wrong).toEqual([]);
  });

  // In dark an outline status control paints the full tint: on an Alert of the full tint it is gone.
  // `tertiary` is left out: its controls paint the neutral Alert's own gray in light and show by
  // their ring there (the secondary ones are the gray parts below).
  test('an outline Button, IconButton, Badge and Chip of the Alert\'s own color show on it', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const lost = REGION_IDS.flatMap(region => lostControls(reads, region, ['primary', 'secondary', ...STATUS]));
    expect(lost).toEqual([]);
  });

  test('a seed colors the Alert: its tint, readable text, and its own controls apart from it', async ({ page, testPage }) => {
    test.slow(); // thirteen seeds, each with a read of the four regions
    await open(page, testPage);
    const wrong: string[] = [];
    for (const seed of SEEDS) {
      await seedStatuses(page, () => seed);
      const reads = await read(page, undefined, '-(message|plain|tertiary|card)/');
      wrong.push(...REGION_IDS.flatMap(region => [
        ...STATUS.flatMap(a => offSurface(`${region}/${a}`, reads[`${region}/${a}-message/alert`], surfaceOf(reads, region, a))),
        ...faintTexts(reads, region, APPEARANCES),
        ...lostControls(reads, region, STATUS),
      ]).map(line => `${seed} ${line}`));
    }
    expect(wrong).toEqual([]);
  });

  // A toggle that is off keeps 3:1 on every neutral Alert, as on a primary Card. Otherwise no new
  // limit: a field that stands out at 3:1 in a Card does in an Alert of the same appearance, and one
  // that stays under it in a Card is no fainter in the Alert.
  test('fields and unchecked toggles keep the edge they have in a Card', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const faint = ['light', 'dark'].flatMap(region => APPEARANCES.flatMap(a => ['input', 'select', 'textarea', 'checkbox', 'radio', 'switch'].flatMap(part => {
      const [inAlert, inCard] = [edge(reads[`${region}/edges-alert-${a}/${part}`]), edge(reads[`${region}/edges-card-${a}/${part}`])];
      const want = isNeutral(a) && TOGGLES.includes(part) ? GRAPHIC : Math.min(GRAPHIC, inCard - 0.02);
      return inAlert >= want ? [] : [`${region}/${a}/${part}: ${f(inAlert)}:1, ${f(inCard)}:1 in a Card, wants ${f(want)}`];
    })));
    expect(faint).toEqual([]);
  });

  // ── schemes, tokens and preferences ─────────────────────────────────────────────────────────────

  for (const [region, other] of [['light', 'dark'], ['dark', 'light']] as const) {
    test(`an Alert in a ${other} island on a ${region} page looks as on a ${other} page`, async ({ page, testPage }) => {
      await open(page, testPage);
      const reads = await read(page);
      const wrong = ['wrapper', 'self'].flatMap(place => [
        ...['danger', 'primary'].flatMap(a => {
          const island = `${region}/island-${place}-${a}`;
          return [
            ...offSurface(island, reads[`${island}/alert`], surfaceOf(reads, other, a)),
            ...unlike(reads, island, `${other}/${a}-message`, MESSAGE_PARTS),
          ];
        }),
      ]);
      expect(wrong).toEqual([]);
    });
  }

  test('a page without data-theme keeps the light Alert under a dark system', async ({ page, testPage }) => {
    await open(page, testPage);
    const before = await read(page, 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addStyleTag({ content: ':root { color-scheme: light dark; }' });
    const after = await read(page, 'light');
    const wrong = APPEARANCES.flatMap(a => [
      ...offSurface(a, after[`light/${a}-message/alert`], surfaceOf(before, 'light', a)),
      ...MESSAGE_PARTS.flatMap(part => differences(after[`light/${a}-message/${part}`], before[`light/${a}-message/${part}`]).map(d => `${a}/${part}: ${d}`)),
    ]);
    expect(wrong).toEqual([]);
  });

  test('an app\'s own tint, gray and raised surface reach the Alert', async ({ page, testPage }) => {
    await open(page, testPage);
    await page.addStyleTag({
      content: `:root { --color-bg-tertiary: rgb(222, 226, 240); --color-bg-danger: rgb(255, 205, 225); }
        [data-at-region="dark"] { --color-bg-raised: rgb(20, 40, 60); }`,
    });
    const reads = await read(page);
    const at = (key: string) => reads[key].paint;
    for (const region of ['light', 'card']) {
      for (const a of NEUTRAL) expect(distance(at(`${region}/${a}-message/alert`), [222, 226, 240, 255]), `${region}/${a} is ${hex(at(`${region}/${a}-message/alert`))}`).toBeLessThanOrEqual(SAME);
      expect(distance(at(`${region}/danger-message/alert`), [255, 205, 225, 255]), `${region}/danger is ${hex(at(`${region}/danger-message/alert`))}`).toBeLessThanOrEqual(SAME);
    }
    expect(distance(at('dark/primary-card/card'), [20, 40, 60, 255]), 'the raised surface is the app\'s').toBeLessThanOrEqual(SAME);
    for (const a of APPEARANCES) {
      expect(offSurface(`dark/${a}`, reads[`dark/${a}-message/alert`], surfaceOf(reads, 'dark', a))).toEqual([]);
    }
  });

  test('in print every Alert takes its light surface, and its text reads without it', async ({ page, testPage }) => {
    await open(page, testPage);
    const screen = await read(page, 'light');
    await page.emulateMedia({ media: 'print' });
    const print = await read(page);
    const white: Rgba = [255, 255, 255, 255];
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => [
      ...offSurface(`${region}/${a}`, print[`${region}/${a}-message/alert`], surfaceOf(screen, 'light', a)),
      // most browsers leave an outline surface's background out on paper
      ...['title', 'description', 'link'].flatMap(part => {
        const r = contrast(print[`${region}/${a}-message/${part}`].ink, white);
        return r >= TEXT ? [] : [`${region}/${a}/${part}: ${f(r)}:1 on white paper`];
      }),
    ])).concat(REGION_IDS.flatMap(region => faintTexts(print, region, APPEARANCES)));
    expect(wrong).toEqual([]);
  });

  // The edge of a surface reaches 3:1 when the system asks for more contrast, as the docs promise;
  // the other bordered surfaces are in design-defaults.spec.ts ("more contrast").
  test('with more contrast the border of every Alert reaches 3:1 on the page and on a Card, in the color of its status', async ({ page, testPage }) => {
    await open(page, testPage);
    const normal = await read(page, undefined, '-message/alert');
    await page.emulateMedia({ contrast: 'more' });
    const reads = await read(page);
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const alert = reads[`${region}/${a}-message/alert`];
      // the hues the status has here: its border without more contrast, and its text
      const own = [normal[`${region}/${a}-message/alert`].border!, reads[`${region}/${a}-message/title`].ink].map(hue).filter(h => h !== null);
      const is = hue(alert.border!);
      return [
        ...faintEdges(reads, region, a),
        ...(isNeutral(a) || (is !== null && own.some(h => turn(is, h) <= SAME_HUE)) ? []
          : [`${region}/${a}: border ${hex(alert.border)} has hue ${is?.toFixed(0) ?? 'none'}, the status ${own.map(h => h.toFixed(0)).join(' and ')}`]),
        ...offSurface(`${region}/${a}`, alert, surfaceOf(reads, region, a)),
      ];
    })).concat(REGION_IDS.flatMap(region => faintTexts(reads, region, APPEARANCES)));
    expect(wrong).toEqual([]);
  });

  test('with more contrast a seeded border reaches 3:1 too, in the hue of its seed', async ({ page, testPage }) => {
    await page.emulateMedia({ contrast: 'more' });
    await open(page, testPage);
    const wrong: string[] = [];
    // every seed on one status, five at a time
    for (let first = 0; first < SEEDS.length; first += STATUS.length) {
      const seedOf = (_: string, i: number) => SEEDS[(first + i) % SEEDS.length];
      await seedStatuses(page, seedOf);
      const reads = await read(page, undefined, '-(message|ring|filled)/(alert|title)$');
      wrong.push(...REGION_IDS.flatMap(region => STATUS.flatMap((a, i) => {
        // a filled Alert paints the seed itself; a seed that is nearly gray has no hue to keep
        const own = [reads[`${region}/${a}-filled/alert`].paint, reads[`${region}/${a}-message/title`].ink].map(hue).filter(h => h !== null);
        const is = hue(reads[`${region}/${a}-message/alert`].border!);
        return [
          ...faintEdges(reads, region, a),
          ...(is === null || !own.length || own.some(h => turn(is, h) <= SAME_HUE) ? [] : [`${region}/${a}: border of hue ${is.toFixed(0)}, the seed ${own.map(h => h.toFixed(0)).join(' and ')}`]),
        ].map(line => `${seedOf(a, i)} ${line}`);
      })));
    }
    expect(wrong).toEqual([]);
  });
});

test.describe('what sits on an outline Alert', () => {
  test.use({ sections: ['AlertPartFixtures'] });

  // ── the gray parts ──────────────────────────────────────────────────────────────────────────────

  // The page's gray is the surface of a light neutral Alert, and as light as the accent tint
  // (#f5f5f5 on #eff6ff, a contrast of 1.00): a secondary Button, which has no border, was not there.
  test('the gray components show on every Alert, at any depth', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page, undefined, '/gray-');
    const lost = REGION_IDS.flatMap(region => [...ON_ALERTS.map(set => [set, set, GRAY_PARTS] as const), ['gray-text', 'gray-nested', ['kbd', 'code']] as const].flatMap(([set, alertSet, parts]) => {
      const alert = reads[`${region}/${alertSet}/alert`].paint;
      const gone = (parts as readonly string[]).filter(part => distance(reads[`${region}/${set}/${part}`].paint, alert) < APART);
      return gone.length ? [`${region}/${set}, on ${hex(alert)}: ${gone.map(part => `${part} ${hex(reads[`${region}/${set}/${part}`].paint)}`).join(', ')}`] : [];
    }));
    expect(lost).toEqual([]);
  });

  test('on every Alert they paint one gray step more in light, and keep their gray in dark', async ({ page, testPage }) => {
    await open(page, testPage);
    // the step is the token a secondary Button used to hover to (gray-150), read where the light page is
    const step = await page.evaluate(() => {
      const el = document.createElement('div');
      el.dataset.at = 'probe/step/token';
      el.style.backgroundColor = 'var(--color-bg-hover-secondary)';
      document.querySelector('[data-at-region="light"]')!.appendChild(el);
    }).then(() => read(page, 'light', '^probe/')).then(reads => reads['probe/step/token'].paint);
    const reads = await read(page, undefined, '/gray-');
    const wrong = REGION_IDS.flatMap(region => ON_ALERTS.flatMap(set => {
      const want = (part: string) => (schemeOf(region) === 'light' ? step : reads[`${region}/gray-region/${part}`].paint);
      const off = GRAY_PARTS.filter(part => distance(reads[`${region}/${set}/${part}`].paint, want(part)) > SAME);
      return off.length ? [`${region}/${set}: ${off.map(part => `${part} ${hex(reads[`${region}/${set}/${part}`].paint)}, not ${hex(want(part))}`).join('; ')}`] : [];
    }));
    expect(wrong).toEqual([]);
  });

  test('hovered and pressed, they step on from their gray on every Alert, with readable text', async ({ page, testPage }) => {
    await open(page, testPage);
    const { rest, hover, pressed } = await readStates(page, PRESSABLE, '/gray-');
    const wrong = REGION_IDS.flatMap(region => ON_ALERTS.flatMap(set => PRESSABLE.flatMap(part => {
      const key = `${region}/${set}/${part}`;
      const alert = rest[`${region}/${set}/alert`].paint;
      const scheme = schemeOf(region);
      const L = (reads: Reads) => lab(reads[key].paint)[0];
      const dir = scheme === 'light' ? -1 : 1;
      return ([['hover', hover], ['pressed', pressed]] as const).flatMap(([state, reads]) => {
        const step = L(reads) - L(rest);
        const text = contrast(reads[key].ink, reads[key].paint);
        return [
          ...(Math.abs(step - dir * STEP[scheme][state]) <= STEP_TOLERANCE ? [] : [`${key}: ${state} steps ${step.toFixed(3)} from ${hex(rest[key].paint)}, wants ${dir * STEP[scheme][state]}`]),
          ...(distance(reads[key].paint, alert) >= APART ? [] : [`${key}: ${state} ${hex(reads[key].paint)} is lost on ${hex(alert)}`]),
          ...(text >= TEXT ? [] : [`${key}: ${state} text ${f(text)}:1`]),
        ];
      });
    })));
    expect(wrong).toEqual([]);
  });

  test('their text keeps 4.5:1 on that gray', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page, undefined, '/gray-');
    const faint = REGION_IDS.flatMap(region => ON_ALERTS.flatMap(set => GRAY_TEXTS.flatMap(part => {
      const { ink, paint } = reads[`${region}/${set}/${part}`];
      const r = contrast(ink, paint);
      return r >= TEXT ? [] : [`${region}/${set}/${part}: ${f(r)}:1`];
    })));
    expect(faint).toEqual([]);
  });

  // Regression guard: the step belongs to the Alert's own surface, not to what is inside it.
  test('a surface inside an Alert starts over', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page);
    const parts = [...GRAY_PARTS, 'segment'];
    const wrong = REGION_IDS.flatMap(region => [
      ...SURFACES.flatMap(surface => unlike(reads, `${region}/inAlert-${surface}`, `${region}/outside-${surface}`, parts)),
      // a Popup rendered in place paints the raised surface, like the primary Card
      ...(region === 'light' || region === 'dark' ? unlike(reads, `${region}/inAlert-popup`, `${region}/outside-card`, parts) : []),
      // a Card in an Alert of every status
      ...STATUS.flatMap(a => unlike(reads, `${region}/followIn-${a}`, `${region}/outside-card`, parts)),
    ]);
    expect(wrong).toEqual([]);
  });

  // ── what follows the surface ────────────────────────────────────────────────────────────────────

  // These parts paint nothing at rest and take their hover and pressed steps from the surface under
  // them, toward a tint of their own. On the gray of a neutral Alert the default ghost Button's tint
  // is that same gray, and on the danger tint it is the lighter of the two, so stepping toward it
  // gives no hover at all, or one that lightens and has no room left when pressed. A primary
  // ModalCloseButton did the same.
  test('a ghost Button or SegmentedControl, a ModalCloseButton, a NavLink, a MenuItem, a Breadcrumb link and a hoverable row step from the Alert\'s own surface', async ({ page, testPage }) => {
    await open(page, testPage);
    const { rest, hover, pressed } = await readStates(page, [...FOLLOWERS_ON_ALERT, 'row'], '/follow-');
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const set = `${region}/follow-${a}`;
      const scheme = schemeOf(region);
      const L = (reads: Reads, part: string) => lab(reads[`${set}/${part}`].paint)[0];
      const from = L(rest, 'alert');
      const dir = scheme === 'light' ? -1 : 1;
      // a table row is not pressable, so it takes the hover step only
      const states = [...FOLLOWERS_ON_ALERT.flatMap(part => [[part, 'hover', hover], [part, 'pressed', pressed]] as const), ['row', 'hover', hover] as const];
      const tinted = Object.entries({ hover, pressed }).flatMap(([state, reads]) => tintedSegments(reads, set).map(line => `${state} ${line}`));
      return tinted.concat(states.flatMap(([part, state, reads]) => {
        const step = L(reads, part) - from;
        const beyond = dir * step - STEP[scheme][state];
        const { ink, paint } = reads[`${set}/${part}`];
        const text = contrast(ink, paint);
        return [
          ...((AT_LEAST_THE_STEP.includes(part) ? beyond : -Math.abs(beyond)) >= -STEP_TOLERANCE ? [] : [`${set}/${part}: ${state} steps ${step.toFixed(3)} from ${hex(rest[`${set}/alert`].paint)}, wants ${dir * STEP[scheme][state]}`]),
          ...(text >= TEXT ? [] : [`${set}/${part}: ${state} text ${f(text)}:1`]),
        ];
      }));
    }));
    expect(wrong).toEqual([]);
  });

  // Regression guard: what makes the steps work on the Alert's surface stays with that surface.
  test('in a surface inside an Alert the hover and pressed steps start over', async ({ page, testPage }) => {
    test.slow(); // three reads of the parts in every surface, in and outside an Alert
    await open(page, testPage);
    const states = await readStates(page, [...PRESSABLE, ...FOLLOWERS], '/(inAlert-|outside-|followIn-|followOut-)');
    const wrong = Object.entries(states).flatMap(([state, reads]) => REGION_IDS.flatMap(region => [
      // what follows the surface in a Card, in an Alert of every appearance, and the gray parts in
      // one in an Alert of every status
      ...APPEARANCES.flatMap(a => unlike(reads, `${region}/followIn-${a}`, `${region}/followOut-${a}`, FOLLOWERS)),
      ...STATUS.flatMap(a => unlike(reads, `${region}/followIn-${a}`, `${region}/outside-card`, PRESSABLE)),
      // they and the gray parts in every surface, in a neutral Alert
      ...SURFACES.flatMap(surface => unlike(reads, `${region}/inAlert-${surface}`, `${region}/outside-${surface}`, [...PRESSABLE, ...FOLLOWERS])),
      ...(region === 'light' || region === 'dark' ? unlike(reads, `${region}/inAlert-popup`, `${region}/outside-card`, [...PRESSABLE, ...FOLLOWERS]) : []),
    ]).map(line => `${state} ${line}`));
    expect(wrong).toEqual([]);
  });

  test('a placeholder is a tint of the Alert\'s own surface', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page, undefined, '/follow-');
    const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => {
      const at = (part: string) => reads[`${region}/follow-${a}/${part}`];
      // a fifth of the secondary text color in the surface under it, as on a Card
      const off = labDistance(lab(at('skeleton').strike), mix(at('alert').surface, lab(at('secondary').ink), 0.2));
      return off <= SAME ? [] : [`${region}/${a}: ${hex(at('skeleton').strike)} on ${hex(at('alert').paint)}, ${f(off)} off`];
    }));
    expect(wrong).toEqual([]);
  });

  for (const [region, other] of [['light', 'dark'], ['dark', 'light']] as const) {
    test(`in a ${other} island on a ${region} page they look as on a ${other} page`, async ({ page, testPage }) => {
      await open(page, testPage);
      const reads = await read(page, undefined, '/(gray-primary|island-)');
      expect(['wrapper', 'self'].flatMap(place => unlike(reads, `${region}/island-${place}`, `${other}/gray-primary`, [...GRAY_PARTS, 'segment']))).toEqual([]);
    });
  }

  // ── browsers without relative colors ────────────────────────────────────────────────────────────

  // There a part paints its hover and pressed tints as they are, not a step from its surface (before
  // Chrome 119, Safari 16.4 and Firefox 128). The hover tint of a primary ghost Button is the gray of
  // a light neutral Alert, so the Alert has to give both states a color of their own. The tints of a
  // ghost Button in the Alert's own color show on it as they are, with no room for a step beyond the
  // pressed one: its text is close to 4.5:1 there.
  test.describe('without relative colors', () => {
    // one engine without them behaves as another: the prebuilt stylesheet stands for the builds
    test.skip(({ harnessPage }) => harnessPage !== '/test.html', 'the rules are the same in every build');

    test('a hover and a further pressed step show on every Alert, with readable text, and start over in a Card in it', async ({ page, testPage }) => {
      const stylesheets = await withoutRelativeColors(page);
      await open(page, testPage);
      expect(stylesheets.count, 'stylesheets rewritten').toBeGreaterThan(0);
      // the rewrite took effect: no relative color is left in the page's rules, and each condition
      // that asks for one is false
      const { left, asked, met } = await page.evaluate(() => {
        const found = { left: [] as string[], asked: 0, met: [] as string[] };
        const walk = (rules: CSSRuleList) => {
          for (const rule of Array.from(rules)) {
            if (rule instanceof CSSSupportsRule && /\(no-from /.test(rule.conditionText)) {
              found.asked++;
              if (/^\(color: ?[a-z]+\(no-from /.test(rule.conditionText) && CSS.supports(rule.conditionText)) found.met.push(rule.conditionText);
            }
            if (rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule) walk(rule.cssRules);
            if (rule instanceof CSSStyleRule && /[a-z]\(\s*from\s/i.test(rule.style.cssText)) found.left.push(rule.selectorText);
          }
        };
        for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
        return found;
      });
      expect(left, 'rules that still use a relative color').toEqual([]);
      expect(asked, 'conditions that ask for one').toBeGreaterThanOrEqual(5);
      expect(met, 'conditions that are still true').toEqual([]);
      // and a ghost Button on the page paints its hover tint as it is
      const tint = await page.evaluate(() => {
        const el = document.createElement('div');
        el.dataset.at = 'probe/tint/token';
        el.style.backgroundColor = 'var(--color-bg-hover-primary)';
        document.querySelector('[data-at-region="light"]')!.appendChild(el);
      }).then(() => read(page, 'light', '^probe/')).then(reads => reads['probe/tint/token'].paint);

      const parts = [...FOLLOWERS_ON_ALERT.map(part => ['follow', part] as const), ['gray', 'button'], ['gray', 'segment']] as const;
      const { rest, hover, pressed } = await readStates(page, parts.map(([, part]) => part), `/(follow|followIn|followOut|gray)-(region|${APPEARANCES.join('|')})/`);
      expect(distance(hover['light/follow-region/ghost'].paint, tint), 'a ghost Button hovers to its tint on the page').toBeLessThanOrEqual(SAME);

      const wrong = REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => parts.flatMap(([set, part]) => {
        const key = `${region}/${set}-${a}/${part}`;
        // the part where there is no Alert around it; the buttons in this color are in a Card
        const outside = part.endsWith('Own') ? `${region}/followOut-${a}/${part}` : `${region}/${set}-region/${part}`;
        const alert = rest[`${region}/${set}-${a}/alert`].paint;
        const [r, h, p] = [rest, hover, pressed].map(reads => reads[key]);
        // a step is at least what the part takes there in this browser, where that is under APART
        const step = (from: Reads, to: Reads) => Math.min(APART, distance(from[outside].paint, to[outside].paint) - 0.02);
        const steps: [string, Rgba, Rgba, number][] = [
          ['hover on the Alert', alert, h.paint, APART],
          ['pressed on the Alert', alert, p.paint, APART],
          ['rest to hover', r.paint, h.paint, step(rest, hover)],
          ['hover to pressed', h.paint, p.paint, step(hover, pressed)],
        ];
        const dir = schemeOf(region) === 'light' ? -1 : 1;
        return [
          ...steps.filter(([, from, to, want]) => distance(from, to) < want).map(([what, from, to, want]) => `${key}: ${what} ${hex(from)} to ${hex(to)}, ${f(distance(from, to))} apart, wants ${f(want)}`),
          ...steps.filter(([what, from, to]) => what !== 'rest to hover' && dir * (lab(to)[0] - lab(from)[0]) <= 0).map(([what, from, to]) => `${key}: ${what} ${hex(from)} to ${hex(to)} is not ${dir < 0 ? 'darker' : 'lighter'}`),
          ...([['hover', h], ['pressed', p]] as const).filter(([, { ink, paint }]) => contrast(ink, paint) < TEXT).map(([state, { ink, paint }]) => `${key}: ${state} text ${f(contrast(ink, paint))}:1`),
        ];
      }))).concat(Object.entries({ hover, pressed }).flatMap(([state, reads]) => REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => [
        ...tintedSegments(reads, `${region}/follow-${a}`),
        // a Card in the Alert, next to the same Card outside
        ...unlike(reads, `${region}/followIn-${a}`, `${region}/followOut-${a}`, FOLLOWERS),
      ])).map(line => `${state} ${line}`)));
      expect(wrong).toEqual([]);
    });
  });
});

test.describe('what shows a state on an outline Alert', () => {
  test.use({ sections: ['AlertMarkFixtures'] });

  // A checked box or track and a dot show their state by a fill. The dark fills are mid tones that
  // keep 3:1 on the page and on a Card; the tint of an Alert is lighter than both (2.67 to 2.89:1 for
  // a gray toggle on a half tint). The light tints are guarded here too.
  test('a checked toggle and a dot reach 3:1 on every Alert, and the check or knob 3:1 on its fill, with an accent seed too', async ({ page, testPage }) => {
    await open(page, testPage);
    const wrong: string[] = [];
    for (const seed of ['', '#7c3aed']) {
      await page.evaluate(seed => document.documentElement.style.setProperty('--seed-accent', seed), seed);
      const reads = await read(page, undefined, '/marks-');
      wrong.push(...REGION_IDS.flatMap(region => APPEARANCES.flatMap(a => MARK_COLORS.flatMap(color => MARKS.flatMap(part => {
        const key = `${region}/marks-${a}/${color}-${part}`;
        const { paint, under, mark } = reads[key];
        const shows = edge(reads[key]);
        return [
          ...(shows >= GRAPHIC ? [] : [`${key}: ${f(shows)}:1 (${hex(paint)} on ${hex(under)})`]),
          ...(part === 'dot' || (mark && contrast(mark, paint) >= GRAPHIC) ? [] : [`${key}: its mark ${mark ? `is ${f(contrast(mark, paint))}:1 (${hex(mark)} on ${hex(paint)})` : 'is not there'}`]),
        ].map(line => (seed ? `seed ${seed} ${line}` : line));
      })))));
    }
    expect(wrong).toEqual([]);
  });

  // Regression guard: what lifts a fill on the Alert's surface stays with that surface.
  test('in a surface inside an Alert a checked toggle and a dot start over', async ({ page, testPage }) => {
    await open(page, testPage);
    const reads = await read(page, undefined, '/marks(In|Out)-');
    const marks = (colors: readonly string[]) => colors.flatMap(color => MARKS.map(part => `${color}-${part}`));
    const few = marks(['secondary', 'accent']);
    const wrong = REGION_IDS.flatMap(region => [
      ...SURFACES.flatMap(surface => ['primary', 'danger'].flatMap(a =>
        unlike(reads, `${region}/marksIn-${a}-${surface}`, `${region}/marksOut-${surface}`, surface === 'card' ? marks(MARK_COLORS) : few))),
      ...(region === 'light' || region === 'dark' ? unlike(reads, `${region}/marksIn-popup`, `${region}/marksOut-card`, few) : []),
    ]);
    expect(wrong).toEqual([]);
  });

  // The halo is the focus color at half strength over the surface around the field. A green, amber or
  // cyan one reaches 3:1 on the dark page and on a Card (3.17:1 and more), so it does on an Alert.
  // The blue and the red one do not anywhere in the dark scheme (2.62 and 2.44:1 on the page): there
  // the field's line shows the focus, on the field's own background (focus-ring-contrast.spec.ts).
  test('a focused field shows on every dark Alert: by its halo where it does on the page, else by its line', async ({ page, testPage }) => {
    await open(page, testPage);
    const [focused] = await readForced(page, STATUS.map(s => `${s}-field`), '/marks-', [['focus', 'focus-visible']]);
    const halo = (key: string) => (focused[key].halo ? contrast(focused[key].halo, focused[key].under) : 0);
    const byHalo = STATUS.filter(s => halo(`dark/marks-region/${s}-field`) >= GRAPHIC);
    expect(byHalo).toEqual(expect.arrayContaining(['success', 'warning', 'info']));
    const wrong = ['dark', 'raised'].flatMap(region => APPEARANCES.flatMap(a => STATUS.flatMap(s => {
      const key = `${region}/marks-${a}/${s}-field`;
      const { ring, paint, under } = focused[key];
      const [what, r, colors] = byHalo.includes(s)
        ? ['halo', halo(key), `${hex(focused[key].halo)} on ${hex(under)}`]
        : ['line', ring ? contrast(ring, paint) : 0, `${hex(ring)} on ${hex(paint)}`];
      return r >= GRAPHIC ? [] : [`${key}: ${what} ${f(r)}:1 (${colors})`];
    })));
    expect(wrong).toEqual([]);
  });
});
