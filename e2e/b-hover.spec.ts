import type { CDPSession } from '@playwright/test';
import { test, expect, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['BHoverFixtures', 'SelectOptionStepFixtures'] });

// Hover and pressed steps on one scale (fixtures: BHoverFixtures in e2e/fixtures/b-fixtures.tsx and
// SelectOptionStepFixtures in e2e/fixtures/step-fixtures.tsx; for a fill nested three levels deep,
// BDeepFillHoverFixtures in e2e/fixtures/b-fixtures.tsx, read by the last describe).
//
// Every pressable part that tints under the pointer moves its background the same OKLCH lightness
// step from rest: in light 0.045 hovered and 0.08 pressed, in dark 0.08 and 0.14 (+-0.006), in the
// tint it hovers to in 1.15.1 (its hue; a neutral one stays grey) and in the direction it moved in
// 1.15.1 (light: darker, but a filled primary lighter; dark: lighter, but a filled one darker).
// Breadcrumb links and the segments that are not selected take the same steps from what is under
// them. Text keeps 4.5:1 at rest, hovered and pressed (an icon 3:1), the press is a step past the
// hover (1.06:1, the same way), seeded controls keep those guarantees, and a hoverable Table row
// takes the hover step and no pressed one.
//
// What is read is what is painted: the background of the control (of a segment's label, of a table
// row's first cell) composited over every background under it, in floating point, as the colors
// resolve, then turned into OKLCH. So the step has to be the control's own background (or that of
// an element around it), not a pseudo-element. The states are forced with the DevTools protocol on
// the control and every element around it in its cell (as a pointer sets them), with transitions
// off, in Chromium (the only engine with the protocol). The last tests but one move a real pointer
// over a sample of parts and wait for the transition, in every engine (CROSS_ENGINE_SPECS).

/** Why a test that forces states through the DevTools protocol runs in Chromium only. */
const CDP_ONLY = 'the states are forced through the DevTools protocol, which only Chromium has';
const STEP = { light: { hover: 0.045, pressed: 0.08 }, dark: { hover: 0.08, pressed: 0.14 } } as const;
const TOLERANCE = 0.006;
const MIN_PRESS_STEP = 1.06;
/** A hue may wander this far from the tint the control hovered to in 1.15.1. */
const HUE_TOLERANCE = 12;
/** The hue of each state where hovered and pressed paint apart (HOVER_HUE). */
type StateHue = { hover: number; pressed: number };
/** Under this chroma a paint is grey; a tinted step stays above it. */
const GREY = 0.02;

type Scheme = keyof typeof STEP;
const SURFACES = { light: 'the light page', card: 'a light Card', dark: 'the dark page', raised: 'a dark Card' } as const;
type Surface = keyof typeof SURFACES;
const schemeOf = (surface: string): Scheme => (surface === 'light' || surface === 'card' ? 'light' : 'dark');

/** The hue (OKLCH, degrees) each colour appearance hovered to in 1.15.1: on a tint (outline and
 *  ghost) and on a fill, hovered and pressed. The neutral appearances are grey. Measured 2026-12-22
 *  on this harness, where hovered and pressed share one hue.
 *  Warning is the amber of the system review (it was orange, 96 and 45 light, 46 and 45 dark), and
 *  its fill paints two hues 16 degrees apart: one hue for both, held at 73, let either state paint
 *  anywhere from 61 to 85, so a hover that painted the pressed hue (or a press the hover's) passed.
 *  So warning is held per state, with the tolerance of the others, which tells the two fill hues
 *  apart (a hover in the pressed hue is 16 off). Measured 2026-12-25 on a7889ef4, on the page, a
 *  Card and in the third fills: on a tint 96 hovered and 94 to 96 pressed in light, 58 and 58 in
 *  dark; on a fill 81 hovered and 65 pressed in both schemes. */
const HOVER_HUE: Record<Scheme, Record<'tint' | 'filled', Record<string, number | StateHue>>> = {
  light: {
    tint: { accent: 255, success: 163, danger: 18, warning: { hover: 96, pressed: 95 }, info: 204 },
    filled: { accent: 264, success: 166, danger: 28, warning: { hover: 81, pressed: 65 }, info: 224 },
  },
  dark: {
    tint: { accent: 267, success: 169, danger: 26, warning: { hover: 58, pressed: 58 }, info: 227 },
    filled: { accent: 264, success: 166, danger: 27, warning: { hover: 81, pressed: 65 }, info: 224 },
  },
};
const NEUTRAL = new Set(['primary', 'secondary', 'tertiary', 'plain']);

// ── colour maths (Node side) ────────────────────────────────────────────────────────────────────

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** OKLCH of an sRGB colour with channels 0..1: [L, C, h]. */
function oklch([r, g, b]: number[]): [number, number, number] {
  const [R, G, B] = [r, g, b].map(linear);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [L, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360];
}
const luminance = ([r, g, b]: number[]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hueGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const f3 = (n: number) => n.toFixed(3);
const hex = (c: number[]) => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');

// ── reading the paint (page side) ───────────────────────────────────────────────────────────────

type TextRead = { ink: number[]; under: number[]; icon: boolean; text: string };
type CellRead = { cell: string; paint: number[]; texts: TextRead[] };

/** Runs in the page: per cell matching `selector`, the paint under its control (its background over
 *  every background around it, as floating-point sRGB 0..1) and each of its texts (a field: its
 *  value; an icon-only control: its icon) with its colour composited over the paint under it. */
function readCells(selector: string): CellRead[] {
  const probe = document.createElement('span');
  document.body.appendChild(probe);
  const toSrgb = (color: string) => {
    probe.style.color = '';
    probe.style.color = `color(from ${color} srgb r g b / alpha)`;
    const m = getComputedStyle(probe).color.match(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)/);
    if (!m) throw new Error(`cannot read ${color} (${getComputedStyle(probe).color})`);
    const alpha = m[4] === undefined ? 1 : Number(m[4]);
    return [Number(m[1]), Number(m[2]), Number(m[3])].map(v => Math.min(1, Math.max(0, v))).concat(alpha);
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const paintAt = (el: Element) => {
    const layers: number[][] = [];
    for (let at: Element | null = el; at; at = at.parentElement) {
      const bg = toSrgb(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [1, 1, 1, 1]).slice(0, 3);
  };
  const inkAt = (el: Element, text: string, icon: boolean) => {
    const ink = toSrgb(getComputedStyle(el).color);
    for (let at: Element | null = el; at; at = at.parentElement) ink[3] *= parseFloat(getComputedStyle(at).opacity);
    const under = paintAt(el);
    return { ink: over(ink, under.concat(1)).slice(0, 3), under, icon, text };
  };
  const out: CellRead[] = [];
  for (const cell of Array.from(document.querySelectorAll(selector))) {
    const control = cell.querySelector('[data-b-hover-control]') ?? cell.querySelector('a[href], button, input:not([type=hidden]), select, textarea, summary');
    if (!control) continue;
    // a segment paints on its label, a table row on its cells
    let painted: Element = control;
    if (control.matches('input[type=radio]')) painted = control.closest('label') ?? control;
    if (control.matches('tr')) painted = control.querySelector('td') ?? control;
    const texts: TextRead[] = [];
    if (control.matches('input:not([type=radio]), textarea, select')) {
      const field = control as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      const value = field instanceof HTMLSelectElement ? field.selectedOptions[0]?.textContent ?? '' : field.value;
      texts.push(inkAt(field, value.slice(0, 24), false));
    } else {
      const walker = document.createTreeWalker(painted === control ? control : painted, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent?.trim() || !el || el.closest('svg, .vane-sr-only, .sr-only, [aria-hidden="true"]')) continue;
        texts.push(inkAt(el, t.textContent.trim().slice(0, 24), false));
      }
      const svg = control.querySelector('svg');
      if (!texts.length && svg) texts.push(inkAt(svg, 'icon', true));
    }
    out.push({ cell: cell.getAttribute('data-b-hover-cell') ?? cell.getAttribute('data-b-seed-cell') ?? '', paint: paintAt(painted), texts });
  }
  probe.remove();
  return out;
}

type States = { rest: CellRead; hover: CellRead; pressed: CellRead };

/** Forces rest, `:hover` and `:hover:active` on the control of every cell matching `selector` and
 *  on each element around it in its cell, with transitions off, and reads each state. */
async function readStates(page: Page, selector: string): Promise<Map<string, States>> {
  await page.waitForSelector(selector);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  await page.evaluate((selector) => {
    for (const cell of Array.from(document.querySelectorAll(selector))) {
      const control = cell.querySelector('[data-b-hover-control]') ?? cell.querySelector('a[href], button, input:not([type=hidden]), select, textarea, summary');
      for (let el: Element | null = control; el && el !== cell.parentElement; el = el.parentElement) el.setAttribute('data-b-point', '');
    }
  }, selector);
  const cdp: CDPSession = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-b-point]' });
  const reads: Record<string, CellRead[]> = {};
  for (const [state, classes] of [['rest', []], ['hover', ['hover']], ['pressed', ['hover', 'active']]] as const) {
    await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
    reads[state] = await page.evaluate(readCells, selector);
  }
  await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
  await cdp.detach();
  const out = new Map<string, States>();
  reads.rest.forEach((rest, i) => out.set(rest.cell, { rest, hover: reads.hover[i], pressed: reads.pressed[i] }));
  return out;
}

type Cell = { id: string; surface: Surface; appearance: string; variant: string; kind: string };
const parseCell = (id: string): Cell => {
  const [, surface, appearance, variant, kind] = id.split('-');
  return { id, surface: surface as Surface, appearance, variant: appearance === 'plain' ? 'plain' : variant, kind: appearance === 'plain' ? variant : kind };
};

/** The direction a control's hover moved in 1.15.1: -1 darker, +1 lighter. */
function direction(scheme: Scheme, appearance: string, variant: string): number {
  if (scheme === 'light') return variant === 'filled' && appearance === 'primary' ? 1 : -1;
  return variant === 'filled' ? -1 : 1;
}

/** The lightness steps of one control: a list of what is off the scale (empty when on it). */
function stepFailures(label: string, scheme: Scheme, dir: number, states: States, pressed = true): string[] {
  const [r, h, p] = [states.rest.paint, states.hover.paint, states.pressed.paint].map(oklch);
  const want = STEP[scheme];
  const paints = `rest ${hex(states.rest.paint)} L${f3(r[0])}, hover ${hex(states.hover.paint)} L${f3(h[0])}, pressed ${hex(states.pressed.paint)} L${f3(p[0])}`;
  const out: string[] = [];
  const dh = h[0] - r[0];
  if (Math.abs(dh - dir * want.hover) > TOLERANCE) out.push(`${label}: hover steps ${f3(dh)}, wants ${f3(dir * want.hover)} (${paints})`);
  if (pressed) {
    const dp = p[0] - r[0];
    if (Math.abs(dp - dir * want.pressed) > TOLERANCE) out.push(`${label}: pressed steps ${f3(dp)}, wants ${f3(dir * want.pressed)} (${paints})`);
  }
  return out;
}

/** Whether the hover and pressed paints keep the tint the control hovered to in 1.15.1. */
function tintFailures(label: string, scheme: Scheme, appearance: string, variant: string, states: States): string[] {
  const out: string[] = [];
  for (const [state, read] of [['hover', states.hover], ['pressed', states.pressed]] as const) {
    const [, chroma, hue] = oklch(read.paint);
    if (NEUTRAL.has(appearance)) {
      if (chroma > GREY) out.push(`${label}: ${state} paints a tint (chroma ${f3(chroma)}, hue ${hue.toFixed(0)}) where it was grey`);
      continue;
    }
    const hues = HOVER_HUE[scheme][variant === 'filled' ? 'filled' : 'tint'][appearance];
    const want = typeof hues === 'number' ? hues : hues[state];
    if (chroma < GREY || hueGap(hue, want) > HUE_TOLERANCE) out.push(`${label}: ${state} paints hue ${hue.toFixed(0)} chroma ${f3(chroma)}, wants hue ${want} +-${HUE_TOLERANCE}`);
  }
  return out;
}

/** Text at 4.5:1 (an icon 3:1) at rest, hovered and pressed. */
function textFailures(label: string, states: States): string[] {
  const out: string[] = [];
  for (const [state, read] of Object.entries(states)) {
    for (const t of read.texts) {
      const r = ratio(t.ink, t.under);
      if (r < (t.icon ? 3 : 4.5)) out.push(`${label} (${state}) "${t.text}": ${r.toFixed(2)}:1, ${hex(t.ink)} on ${hex(t.under)}`);
    }
  }
  return out;
}

/** The press: at least 1.06:1 past the hover paint, going on the way the hover went. */
function pressFailures(label: string, states: States): string[] {
  const [r, h, p] = [states.rest.paint, states.hover.paint, states.pressed.paint];
  if (hex(r) === hex(h)) return [`${label}: no hover step (rest and hover ${hex(r)})`];
  const towards = Math.sign(luminance(h) - luminance(r));
  const sameWay = Math.sign(luminance(p) - luminance(h)) === towards;
  const step = ratio(h, p);
  if (sameWay && step >= MIN_PRESS_STEP) return [];
  return [`${label}: pressed ${hex(p)} is ${sameWay ? `${step.toFixed(3)}:1 past` : 'back towards rest from'} the hover ${hex(h)} (rest ${hex(r)})`];
}

/** A filled NavLink or MenuItem that is not current paints nothing at rest and its fill under the
 *  pointer: that is a state change, not a tint step, so it is held only to the text and press rules. */
const restsUnpainted = (c: Cell) => c.variant === 'filled' && (c.kind === 'navLink' || c.kind === 'menuItem');

// ── 18, 20, 21: every control that tints ────────────────────────────────────────────────────────

test.describe('Hover and pressed steps', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', CDP_ONLY);
  test.describe.configure({ timeout: 120_000 });

  for (const [surface, where] of Object.entries(SURFACES) as [Surface, string][]) {
    const scheme = schemeOf(surface);
    test(`every control steps ${STEP[scheme].hover} hovered and ${STEP[scheme].pressed} pressed, in its own tint and direction (${where})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-hover-surface="${surface}"]`);
      const failures: string[] = [];
      let checked = 0;
      for (const [id, states] of reads) {
        const cell = parseCell(id);
        if (cell.kind === 'breadcrumb' || cell.kind === 'segment' || cell.kind === 'tableRow' || restsUnpainted(cell)) continue;
        checked++;
        failures.push(...stepFailures(id, scheme, direction(scheme, cell.appearance, cell.variant), states));
        failures.push(...tintFailures(id, scheme, cell.appearance, cell.variant, states));
      }
      // 8 appearances x (8 kinds outline + 11 ghost + 11 filled, less the 2 unpainted) + the close button
      expect(checked).toBe(8 * (8 + 11 + 9) + 1);
      expect(failures).toEqual([]);
    });

    test(`text keeps 4.5:1 at rest, hovered and pressed, and the press is a step past the hover (${where})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-hover-surface="${surface}"]`);
      const failures: string[] = [];
      for (const [id, states] of reads) {
        failures.push(...textFailures(id, states));
        // a hoverable table row is not pressable (checked below)
        if (parseCell(id).kind !== 'tableRow') failures.push(...pressFailures(id, states));
      }
      expect(reads.size).toBe(8 * (8 + 11 + 11) + 4);
      expect(failures).toEqual([]);
    });
  }
});

// ── 19: Breadcrumb links and unselected segments ────────────────────────────────────────────────

test.describe('Breadcrumb links and segments that are not selected', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', CDP_ONLY);
  for (const [surface, where] of Object.entries(SURFACES) as [Surface, string][]) {
    const scheme = schemeOf(surface);
    test(`step their background from what is under them like any control (${where})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-hover-surface="${surface}"][data-b-hover-variant="plain"]`);
      const failures: string[] = [];
      for (const kind of ['breadcrumb', 'segment']) {
        const id = `bh-${surface}-plain-${kind}`;
        const states = reads.get(id)!;
        // rest: the surface under it (the page or Card for a link, the track for a segment)
        failures.push(...stepFailures(id, scheme, scheme === 'light' ? -1 : 1, states));
        failures.push(...tintFailures(id, scheme, 'plain', 'plain', states));
        failures.push(...textFailures(id, states));
        failures.push(...pressFailures(id, states));
      }
      expect(failures).toEqual([]);
    });
  }
});

// ── 23: a hoverable Table row ───────────────────────────────────────────────────────────────────

test.describe('A hoverable Table row', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', CDP_ONLY);
  for (const [surface, where] of Object.entries(SURFACES) as [Surface, string][]) {
    const scheme = schemeOf(surface);
    test(`tints by the hover step and has no pressed step (${where})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-hover-surface="${surface}"][data-b-hover-variant="plain"]`);
      const id = `bh-${surface}-plain-tableRow`;
      const states = reads.get(id)!;
      expect([...stepFailures(id, scheme, scheme === 'light' ? -1 : 1, states, false), ...textFailures(id, states)]).toEqual([]);
      expect(hex(states.pressed.paint), 'pressed paints the hover tint').toBe(hex(states.hover.paint));
    });
  }
});

// ── 22: seeds ───────────────────────────────────────────────────────────────────────────────────

test.describe('Seeded controls', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', CDP_ONLY);
  for (const scheme of ['light', 'dark'] as const) {
    test(`keep 4.5:1 and a press past the hover, and take the same lightness steps (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-seed-scheme="${scheme}"]`);
      const failures: string[] = [];
      for (const [id, states] of reads) {
        failures.push(...textFailures(id, states));
        failures.push(...pressFailures(id, states));
        // the seed decides the direction (a seed close to its text's limit lightens); the amount is the scheme's
        const [r, h] = [oklch(states.rest.paint)[0], oklch(states.hover.paint)[0]];
        failures.push(...stepFailures(id, scheme, Math.sign(h - r) || 1, states));
      }
      expect(reads.size).toBe(3 * 3);
      expect(failures).toEqual([]);
    });
  }
});

// ── 18: options of the open Select list ─────────────────────────────────────────────────────────

/** The paint of an option of the open list (its background over the list's over the surface), in
 *  floating-point sRGB, and its text over it. */
async function optionRead(select: Locator, value: string): Promise<{ paint: number[]; ink: number[] }> {
  return select.locator(`option[value="${value}"]`).evaluate((option) => {
    const probe = document.createElement('span');
    document.body.appendChild(probe);
    const toSrgb = (color: string) => {
      probe.style.color = `color(from ${color} srgb r g b / alpha)`;
      const m = getComputedStyle(probe).color.match(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)/)!;
      return [Number(m[1]), Number(m[2]), Number(m[3])].map(v => Math.min(1, Math.max(0, v))).concat(m[4] === undefined ? 1 : Number(m[4]));
    };
    const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
    const select = option.closest('select')!;
    const layers = [toSrgb(getComputedStyle(option).backgroundColor), toSrgb(getComputedStyle(select, '::picker(select)').backgroundColor)];
    for (let at: Element | null = select.parentElement; at; at = at.parentElement) {
      const bg = toSrgb(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    const paint = layers.reverse().reduce((under, layer) => over(layer, under), [1, 1, 1, 1]);
    const ink = over(toSrgb(getComputedStyle(option).color), paint);
    probe.remove();
    return { paint: paint.slice(0, 3), ink: ink.slice(0, 3) };
  });
}

test.describe('Options of the open Select list', () => {
  test.describe.configure({ timeout: 180_000 });
  for (const surface of ['light', 'dark', 'raised'] as const) {
    const scheme = schemeOf(surface);
    test(`step ${STEP[scheme].hover} hovered and ${STEP[scheme].pressed} pressed (${surface})`, async ({ page, testPage, browserName }) => {
      test.skip(browserName !== 'chromium', CDP_ONLY);
      await page.goto(testPage);
      const supported = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
      test.skip(!supported, 'this engine draws the native picker');
      await page.addStyleTag({ content: '*, ::before, ::after, ::picker(select) { transition: none !important; animation: none !important; }' });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const failures: string[] = [];
      for (const variant of ['outline', 'filled', 'ghost']) {
        for (const appearance of ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info']) {
          const id = `sos-${surface}-${variant}-${appearance}`;
          const select = page.getByTestId(id);
          await select.scrollIntoViewIfNeeded();
          await select.click();
          await expect.poll(() => select.evaluate(el => el.matches(':open')), `${id} opens its list`).toBe(true);
          const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
          const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-testid="${id}"] option[value="b"]` });
          const rest = await optionRead(select, 'b');
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
          const hover = await optionRead(select, 'b');
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover', 'active'] });
          const pressed = await optionRead(select, 'b');
          await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
          const asCell = (read: { paint: number[]; ink: number[] }): CellRead => ({ cell: id, paint: read.paint, texts: [{ ink: read.ink, under: read.paint, icon: false, text: 'option' }] });
          const states = { rest: asCell(rest), hover: asCell(hover), pressed: asCell(pressed) };
          // a filled list is the field's fill and stepped to the fill's hover and pressed shades in
          // 1.15.1 (a filled Button's direction: light darker but primary lighter, dark darker); an
          // outline or ghost list stepped to the appearance's tint (light darker, dark lighter)
          failures.push(...stepFailures(id, scheme, direction(scheme, appearance, variant), states));
          failures.push(...textFailures(id, states));
          await page.keyboard.press('Escape');
          await expect.poll(() => select.evaluate(el => el.matches(':open')), `${id} closes its list`).toBe(false);
        }
      }
      await cdp.detach();
      expect(failures).toEqual([]);
    });
  }
});

// ── a real pointer, in every engine ─────────────────────────────────────────────────────────────

type PointerRead = { paint: number[]; background: string; alpha: number };

/** Runs in the page, in any engine (no DevTools protocol): what is painted under an element (its
 *  background over those around it, as floating-point sRGB 0..1), with its own computed background
 *  and that background's alpha. A segment paints on its label. A colour is read through a relative
 *  colour, which Chromium, Firefox and WebKit serialize as `color(srgb ...)`; `rgb()` is read too. */
function pointerRead(el: Element): PointerRead {
  if (!CSS.supports('color', 'color(from red srgb r g b / alpha)')) throw new Error('this engine cannot read a colour as sRGB through a relative colour');
  const probe = document.createElement('span');
  document.body.appendChild(probe);
  const toSrgb = (color: string) => {
    probe.style.color = '';
    probe.style.color = `color(from ${color} srgb r g b / alpha)`;
    const read = getComputedStyle(probe).color;
    const srgb = read.match(/^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)$/);
    const rgb = read.match(/^rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? \/? ?([\d.]+))?\)$/);
    if (!srgb && !rgb) throw new Error(`cannot read ${color} (${read})`);
    const [r, g, b] = srgb ? [srgb[1], srgb[2], srgb[3]].map(Number) : [rgb![1], rgb![2], rgb![3]].map(v => Number(v) / 255);
    const alpha = (srgb ?? rgb)![4];
    return [r, g, b].map(v => Math.min(1, Math.max(0, v))).concat(alpha === undefined ? 1 : Number(alpha));
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const target = el.matches('input[type=radio]') ? el.closest('label')! : el;
  const background = getComputedStyle(target).backgroundColor;
  const own = toSrgb(background);
  const layers: number[][] = [];
  for (let at: Element | null = target; at; at = at.parentElement) {
    const bg = toSrgb(getComputedStyle(at).backgroundColor);
    if (bg[3] > 0) layers.push(bg);
    if (bg[3] >= 1) break;
  }
  probe.remove();
  return { paint: layers.reverse().reduce((under, layer) => over(layer, under), [1, 1, 1, 1]).slice(0, 3), background, alpha: own[3] };
}

/** The parts a real pointer is moved over (BPointerHoverFixtures in e2e/fixtures/b-fixtures.tsx),
 *  with the appearance and variant that decide the way their step goes. */
const POINTER_PARTS = [
  ['filled-button', 'a filled Button', 'primary', 'filled'],
  ['outline-button', 'an outline Button', 'primary', 'outline'],
  ['ghost-button', 'a ghost Button', 'primary', 'ghost'],
  ['navlink', 'a NavLink', 'primary', 'outline'],
  ['ghost-field', 'a ghost field', 'primary', 'ghost'],
  ['breadcrumb', 'a Breadcrumb link', 'plain', 'plain'],
  ['segment', 'a segment that is not selected', 'plain', 'plain'],
] as const;

// The steps above are read with states forced through the DevTools protocol, which only Chromium
// has. The HOVER AND PRESSED STEPS block of rules.css sits behind an @supports condition that
// Firefox and WebKit pass too, so they compute the same nested relative-colour formulas; an engine
// that computed one invalid would paint a hovered control transparent. So these tests move a real
// pointer, in every engine (b-hover is in CROSS_ENGINE_SPECS): hovered and then pressed, each part
// paints an opaque background of its own, on the step from what it painted at rest.
test.describe('Under a real pointer, in every engine', () => {
  test.use({ sections: ['BPointerHoverFixtures'] });

  for (const scheme of ['light', 'dark'] as const) {
    for (const [part, name, appearance, variant] of POINTER_PARTS) {
      test(`${name} paints an opaque background on the hover step and then on the pressed step, after its transition (${scheme})`, async ({ page, testPage }) => {
        await page.goto(testPage);
        const control = page.getByTestId(`bh-pointer-${scheme}-${part}`);
        await control.scrollIntoViewIfNeeded();
        await page.mouse.move(1, 1);
        const rest = await control.evaluate(pointerRead);
        const restL = oklch(rest.paint)[0];
        const dir = direction(scheme, appearance, variant);
        // what is off: a background that is not opaque, or a step off the scale, once the transition has run
        const off = async (state: string, step: number) => {
          const read = await control.evaluate(pointerRead);
          const out: string[] = [];
          if (read.alpha < 0.999) out.push(`${state}: its background ${read.background} is not opaque`);
          const dl = oklch(read.paint)[0] - restL;
          if (Math.abs(dl - dir * step) > TOLERANCE) out.push(`${state}: steps ${f3(dl)}, wants ${f3(dir * step)} (rest ${hex(rest.paint)} L${f3(restL)}, ${state} ${hex(read.paint)}, ${read.background})`);
          return out;
        };
        const target = part === 'segment' ? control.locator('xpath=ancestor::label[1]') : control;
        const box = (await target.boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await expect.poll(() => off('hovered', STEP[scheme].hover), `${name} hovered`).toEqual([]);
        await page.mouse.down();
        await expect.poll(() => off('pressed', STEP[scheme].pressed), `${name} pressed`).toEqual([]);
        await page.mouse.move(1, 1);
        await page.mouse.up();
      });
    }
  }
});

// ── 18, 20, 21: in a third nested fill ──────────────────────────────────────────────────────────

/** The appearances of the third fills (BDeepFillHoverFixtures): one fill of each. */
const B_FILLS = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'];

/** Runs in the page: the paint of the elements `bdf-<scheme>-<surface>-<part>` by surface, as
 *  floating-point sRGB 0..1: the outline Card around each third fill and the outline Card on the
 *  page that holds the twins (`card`) for `around`, the third fills for `fill`. */
function surfacePaints({ scheme, part }: { scheme: string; part: string }): Record<string, number[]> {
  const probe = document.createElement('span');
  document.body.appendChild(probe);
  const toSrgb = (color: string) => {
    probe.style.color = `color(from ${color} srgb r g b / alpha)`;
    const m = getComputedStyle(probe).color.match(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)/)!;
    return [Number(m[1]), Number(m[2]), Number(m[3])].map(v => Math.min(1, Math.max(0, v))).concat(m[4] === undefined ? 1 : Number(m[4]));
  };
  const over = (top: number[], under: number[]) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
  const out: Record<string, number[]> = {};
  for (const card of Array.from(document.querySelectorAll(`[data-testid^="bdf-${scheme}-"][data-testid$="-${part}"]`))) {
    const layers: number[][] = [];
    for (let at: Element | null = card; at; at = at.parentElement) {
      const bg = toSrgb(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    const surface = card.getAttribute('data-testid')!.slice(`bdf-${scheme}-`.length, -`-${part}`.length);
    out[surface] = layers.reverse().reduce((under, layer) => over(layer, under), [1, 1, 1, 1]).slice(0, 3);
  }
  probe.remove();
  return out;
}

/** Hovered and pressed, the same paint and text color as the twin in an outline Card on the page. */
function twinFailures(label: string, states: States, twin: States): string[] {
  const off = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  const out: string[] = [];
  for (const state of ['hover', 'pressed'] as const) {
    const [read, own] = [states[state], twin[state]];
    if (off(read.paint, own.paint) > 0.004) out.push(`${label} (${state}) paints ${hex(read.paint)}, ${hex(own.paint)} in an outline Card on the page`);
    read.texts.forEach((t, i) => {
      const o = own.texts[i];
      if (o && off(t.ink, o.ink) > 0.004) out.push(`${label} (${state}) "${t.text}" is ${hex(t.ink)}, ${hex(o.ink)} in an outline Card on the page`);
    });
  }
  return out;
}

// Past the two levels of the stop on a fill (fill > outline Card > fill > outline Card > fill), what
// sits in the third fill keeps the colors it has in the outline Card around that fill, so a part
// that paints nothing at rest (a ghost control or field, an outline NavLink or MenuItem, the close
// button, a Breadcrumb link, a ghost segment) steps from that Card's surface, not from the fill:
// hovered and pressed it paints the step it paints in an outline Card on the page, and its own text
// keeps 4.5:1 on it. At rest such a part shows the fill through it under its own text, a gap known
// since before 1.15.1 (KNOWN_DEEP_FILL in catalogue.spec.ts), so its text is read only hovered and
// pressed here. Stepped from the fill (c4037df0), its text read as low as 1.25:1 under the pointer.
test.describe('In a fill nested three levels deep', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', CDP_ONLY);
  test.use({ sections: ['BDeepFillHoverFixtures'] });
  test.describe.configure({ timeout: 180_000 });

  for (const scheme of ['light', 'dark'] as const) {
    test(`a part that paints nothing at rest steps from the outline Card around the fill, as in an outline Card on the page, with its text at 4.5:1 hovered and pressed (${scheme})`, async ({ page, testPage }) => {
      await page.goto(testPage);
      const reads = await readStates(page, `[data-b-deep-scheme="${scheme}"]`);
      const around = await page.evaluate(surfacePaints, { scheme, part: 'around' });
      expect(Object.keys(around).sort()).toEqual(['card', ...B_FILLS].sort());
      // each third fill paints a surface of its own, apart from the Card around it
      const fills = await page.evaluate(surfacePaints, { scheme, part: 'fill' });
      expect(B_FILLS.filter(fill => !fills[fill] || ratio(fills[fill], around[fill]) < 1.2), 'third fills that do not stand apart from the Card around them').toEqual([]);
      const failures: string[] = [];
      for (const [id, states] of reads) {
        const [, , surface, appearance, variant] = id.split('-');
        const fromAround: States = { ...states, rest: { ...states.rest, paint: around[surface] } };
        const dir = direction(scheme, appearance, variant);
        failures.push(...stepFailures(id, scheme, dir, fromAround));
        failures.push(...tintFailures(id, scheme, appearance, variant, states));
        failures.push(...pressFailures(id, fromAround));
        if (surface === 'card') {
          failures.push(...textFailures(id, states));
          continue;
        }
        failures.push(...textFailures(id, { ...states, rest: { ...states.rest, texts: [] } }));
        const twin = reads.get(id.replace(`-${surface}-`, '-card-'));
        if (!twin) failures.push(`${id}: no twin in an outline Card on the page`);
        else failures.push(...twinFailures(id, states, twin));
      }
      // the page Card and 8 third fills, each with 8 appearances x (11 ghost kinds + an outline
      // NavLink and MenuItem) + the close button, a Breadcrumb link and a ghost segment
      expect(reads.size).toBe(9 * (8 * 13 + 3));
      expect(failures).toEqual([]);
    });
  }
});
