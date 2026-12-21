import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PlaceholderContrastFixtures'] });

// A placeholder is text, so it needs 4.5:1 against the field it sits in. The Select placeholder
// and the Input and Textarea placeholders took half of the field's text color, 3.4:1 on white,
// which axe reports for the Select as a serious color-contrast violation. Outline and ghost
// fields now draw it in the secondary text color, checked here in every appearance on a light
// and on a dark page. Filled fields kept that half mix, 1.9 to 3.2:1 on their fill. On the neutral
// fills (primary, secondary) they now reach 4.5:1 and stay lighter than a value. A colour fill
// gives its own text only 4.5 to 5.3:1, so a placeholder at 4.5:1 would be the value's color and an
// empty field would look filled: there the placeholder sits at 3.4:1 or more, lighter than a value.

const MIN_CONTRAST = 4.5;
const MIN_COLOUR_FILL_CONTRAST = 3.4;
const NEUTRAL_FILLS = ['primary', 'secondary'] as const;
const COLOUR_FILLS = ['accent', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

const SCHEMES = ['light', 'dark'] as const;
const VARIANTS = ['outline', 'ghost', 'filled'] as const;
const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;
const KINDS = ['input', 'textarea', 'select'] as const;

/** Placeholder contrast of every fixture, keyed by its id (`select-light-outline-primary`). */
async function measurePlaceholders(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => {
    // a canvas resolves any CSS color (oklch, light-dark, color-mix) to sRGB bytes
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
    // a translucent color is seen blended with what is under it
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
      return (lighter + 0.05) / (darker + 0.05);
    };

    const measured: Record<string, number> = {};
    for (const field of Array.from(document.querySelectorAll('[data-testid^="placeholder-"]:is(input, textarea, select), [data-testid^="value-"]:is(input)'))) {
      const id = field.getAttribute('data-testid')!.replace('placeholder-', '');
      const surface = field.closest('[data-testid^="placeholder-page-"]')!;
      const pageColor = toRgba(getComputedStyle(surface).backgroundColor);
      const background = over(toRgba(getComputedStyle(field).backgroundColor), pageColor);
      // a Select shows its placeholder as the selected (disabled) option, in the field's own color;
      // an Input with a value shows the value
      const text = field.tagName === 'SELECT' || id.startsWith('value-')
        ? getComputedStyle(field).color
        : getComputedStyle(field, '::placeholder').color;
      measured[id] = contrast(over(toRgba(text), background), background);
    }
    return measured;
  });
}

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="placeholder-contrast-section"]');
});

for (const scheme of SCHEMES) {
  for (const variant of VARIANTS) {
    test(`${variant} placeholders read as text on the ${scheme} page in every appearance`, async ({ page }) => {
      const measured = await measurePlaceholders(page);
      const tooFaint: string[] = [];
      for (const appearance of APPEARANCES) {
        for (const kind of KINDS) {
          const id = `${kind}-${scheme}-${variant}-${appearance}`;
          expect(measured[id], `${id} measured`).toBeDefined();
          const min = variant === 'filled' && (COLOUR_FILLS as readonly string[]).includes(appearance)
            ? MIN_COLOUR_FILL_CONTRAST
            : MIN_CONTRAST;
          if (measured[id] < min) tooFaint.push(`${id}: ${measured[id].toFixed(2)}`);
        }
      }
      expect(tooFaint).toEqual([]);
    });
  }
}

test('on a fill the placeholder stays lighter than a value', async ({ page }) => {
  const measured = await measurePlaceholders(page);
  for (const scheme of SCHEMES) {
    for (const appearance of [...NEUTRAL_FILLS, ...COLOUR_FILLS]) {
      const id = `${scheme}-filled-${appearance}`;
      const value = measured[`value-input-${id}`];
      expect(value, `value-input-${id} measured`).toBeDefined();
      // a neutral fill leaves room for a clear step; on a colour fill the step is smaller
      const step = (NEUTRAL_FILLS as readonly string[]).includes(appearance) ? 1 : 0.4;
      for (const kind of KINDS) {
        expect([kind, id, measured[`${kind}-${id}`] < value - step]).toEqual([kind, id, true]);
      }
    }
  }
});

test('the Select placeholder starts selected and muted', async ({ page }) => {
  const select = page.locator('[data-testid="placeholder-select-light-outline-primary"]');
  await expect(select).toHaveValue('');
  const placeholder = await select.evaluate((el) => getComputedStyle(el).color);
  await select.selectOption('ee');
  const value = await select.evaluate((el) => getComputedStyle(el).color);
  // the placeholder still reads apart from a chosen value
  expect(placeholder).not.toBe(value);
});

// axe reads a Select's placeholder as its text; it does not check ::placeholder, and on an Input or
// Textarea it would measure the (empty) value's color instead, so the scan covers the Selects. The
// colour fills keep their placeholder under 4.5:1 on purpose (see the top of this file), so the scan
// leaves them out; the tests above hold them to 3.4:1.
test('axe finds no color-contrast violation on a Select showing its placeholder', async ({ page }) => {
  const notColourFilled = COLOUR_FILLS.map((appearance) => `:not([data-testid$="-filled-${appearance}"])`).join('');
  const results = await new AxeBuilder({ page })
    .include(`[data-testid^="placeholder-select-"]${notColourFilled}`)
    .withRules(['color-contrast'])
    .analyze();
  const serious = results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));
  expect(serious).toEqual([]);
});

// ── placeholders on what they are drawn on, at rest, under the pointer and pressed ───────────────
// A placeholder was given one color for the field at rest on the page, not for the surface it is
// drawn on in each state. A ghost field on a fill takes the fill's text color for its value and the
// fill's own hover and pressed steps (FILL STEPS in rules.css), but its placeholder and the Select's
// placeholder prompt kept the page's secondary text color: 1.07:1 on a success fill in the light
// scheme. A ghost field in a status appearance tints under the pointer while its placeholder stays
// the page's secondary text color: 3.11:1 pressed (warning, dark scheme). Here every placeholder is
// read on what is painted under it (the field's background over the surfaces around it), at rest,
// with `:hover` and with `:hover` and `:active` forced on the field and the parts around it, as a
// real pointer sets them, and next to a value in the same field and state.
// Fixtures: PlaceholderFillFixtures (on the eight filled Cards, a filled Alert and a filled Section),
// PlaceholderStateFixtures (on the page and on a Card), ids
// `<kind>-<scheme>-<variant>[.readonly]-<appearance>-<surface>`.

const STATES = { rest: [], hover: ['hover'], pressed: ['hover', 'active'] } as const;
type State = keyof typeof STATES;
type StateRead = { ratio: number; ink: string; under: string };
type StateReads = Record<State, Record<string, StateRead>>;
// as in PlaceholderFillFixtures (e2e/fixtures/step-fixtures.tsx)
const OTHER_FILLS = [['alert', 'success'], ['alert', 'primary'], ['section', 'warning'], ['section', 'secondary']] as const;
const READONLY_ON_FILL = ['primary', 'success'] as const;
const isNeutralFill = (appearance: string) => (NEUTRAL_FILLS as readonly string[]).includes(appearance);

/** Runs in the page: for every `phs-` field the selector matches, its placeholder (a Select: its
 *  prompt; kind `value`: the value) composited over the paint under it, and the contrast between
 *  the two. */
function readPlaceholderStates(selector: string): Record<string, StateRead> {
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
      const style = getComputedStyle(at);
      if (style.display === 'contents') continue;
      const bg = toRgba(style.backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    return layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]);
  };
  const luminance = (color: number[]) => {
    const [r, g, b] = color.slice(0, 3).map((channel) => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: number[], b: number[]) => {
    const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (lighter + 0.05) / (darker + 0.05);
  };
  const rgb = (c: number[]) => `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;
  const out: Record<string, StateRead> = {};
  for (const field of Array.from(document.querySelectorAll(selector))) {
    const id = field.getAttribute('data-testid')!.slice('phs-'.length);
    const under = paintAt(field);
    const placeholder = !(field instanceof HTMLSelectElement) && !id.startsWith('value-');
    const style = placeholder ? getComputedStyle(field, '::placeholder') : getComputedStyle(field);
    const ink = toRgba(style.color);
    if (placeholder) ink[3] *= parseFloat(style.opacity || '1');
    for (let at: Element | null = field; at; at = at.parentElement) ink[3] *= parseFloat(getComputedStyle(at).opacity);
    const seen = over(ink, under);
    out[id] = { ratio: Math.round(contrast(seen, under) * 100) / 100, ink: rgb(seen), under: rgb(under) };
  }
  return out;
}

/** The `phs-` fields of the section that `match` selects, read at rest, under the pointer and
 *  pressed. */
async function readStates(page: Page, section: string, match: string): Promise<StateReads> {
  const selector = `[data-testid="${section}"] [data-testid^="phs-"]:is(input, textarea, select)${match}`;
  await page.waitForSelector(selector);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
  // the field and every element around it up to the fixture section, as a real pointer over it sets them
  await page.evaluate(({ section, selector }) => {
    const root = document.querySelector(`[data-testid="${section}"]`)!;
    for (const field of Array.from(document.querySelectorAll(selector))) {
      for (let el: Element | null = field; el && el !== root.parentElement; el = el.parentElement) el.setAttribute('data-phs-point', '');
    }
  }, { section, selector });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-phs-point]' });
  const reads = {} as StateReads;
  for (const [state, classes] of Object.entries(STATES) as [State, readonly string[]][]) {
    await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...classes] })));
    reads[state] = await page.evaluate(readPlaceholderStates, selector);
  }
  await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })));
  await cdp.detach();
  return reads;
}

const shown = (read: StateRead) => `${read.ratio.toFixed(2)}:1 (${read.ink} on ${read.under})`;

/** One placeholder to check: its id, the least contrast it needs at rest (under the pointer and
 *  pressed it needs MIN_STATE_CONTRAST, or that floor when lower), the value it has to stay lighter
 *  than in each state, with the step, and the states to check (all three when left out). */
type Case = { id: string; atRest: number; value?: string; step?: number; states?: readonly State[] };

/** Under the pointer and pressed a field paints a step its text color is tuned for and its
 *  placeholder is not: there the placeholder needs the floor of a colour fill, 3.4:1. */
const MIN_STATE_CONTRAST = MIN_COLOUR_FILL_CONTRAST;
/** A placeholder at rest: 4.5:1, or 3.4:1 where it is drawn on a colour fill (see the top). */
const floorOn = (colour: boolean) => (colour ? MIN_COLOUR_FILL_CONTRAST : MIN_CONTRAST);
/** How much lighter than a value a placeholder stays: as on a filled field, a clear step where the
 *  value has room (a neutral fill), a smaller one where it has little (a colour fill, a tint). */
const stepOn = (neutral: boolean) => (neutral ? 1 : 0.4);

/** Every failure of the cases, one line each with its ratio, in every state. */
function failures(reads: StateReads, cases: Case[]): string[] {
  const out: string[] = [];
  for (const { id, atRest, value, step, states = Object.keys(STATES) as State[] } of cases) {
    for (const state of states) {
      const read = reads[state][id];
      if (!read) { out.push(`${id}: not measured`); continue; }
      const floor = state === 'rest' ? atRest : Math.min(atRest, MIN_STATE_CONTRAST);
      if (read.ratio < floor) out.push(`${id} (${state}): ${shown(read)}, under ${floor}:1`);
      if (value === undefined) continue;
      const v = reads[state][value];
      if (!v) { out.push(`${value}: not measured`); continue; }
      if (!(read.ratio <= v.ratio - step!)) out.push(`${id} (${state}): ${shown(read)}, not ${step} below the value's ${shown(v)}`);
    }
  }
  return out;
}

const KIND_IDS = (look: string) => KINDS.map(kind => `${kind}-${look}`);

test.describe('placeholders on what they are drawn on', () => {
  test.describe.configure({ timeout: 120_000 });

  test.describe('on a fill', () => {
    test.use({ sections: ['PlaceholderContrastFixtures', 'PlaceholderFillFixtures'] });

    for (const scheme of SCHEMES) {
      // A ghost field on a fill paints nothing at rest and the fill's own steps under the pointer
      // and pressed, so its placeholder is drawn on the fill: at rest it needs what a filled field's
      // placeholder needs on that fill (4.5:1 on the neutral fills, 3.4:1 on a colour fill), and
      // 3.4:1 on the steps, in every appearance of the field (on a fill its appearance does not show).
      test(`a ghost field's placeholder reads on each filled Card at rest, under the pointer and pressed (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', '[data-testid*="-ghost-"]');
        const cases: Case[] = APPEARANCES.flatMap(fill => APPEARANCES.flatMap(appearance =>
          KIND_IDS(`${scheme}-ghost-${appearance}-card.${fill}`).map(id => ({ id, atRest: floorOn(!isNeutralFill(fill)) }))));
        expect(failures(reads, cases)).toEqual([]);
      });

      // Passes before the fix (the placeholder is too faint to pass for a value); it keeps the fix
      // from drawing the placeholder in the value's own color, the fill's text color.
      test(`a ghost field's placeholder stays lighter than a value on each filled Card, in each state (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', '[data-testid*="-ghost-"]');
        const cases: Case[] = APPEARANCES.flatMap(fill => APPEARANCES.flatMap(appearance => {
          const look = `${scheme}-ghost-${appearance}-card.${fill}`;
          return KIND_IDS(look).map(id => ({ id, atRest: 0, value: `value-${look}`, step: stepOn(isNeutralFill(fill)) }));
        }));
        expect(failures(reads, cases)).toEqual([]);
      });

      test(`a ghost field's placeholder reads on a filled Alert and Section and stays lighter than a value (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', '[data-testid*="-ghost-"]');
        const cases: Case[] = OTHER_FILLS.flatMap(([kind, fill]) => APPEARANCES.flatMap(appearance => {
          const look = `${scheme}-ghost-${appearance}-${kind}.${fill}`;
          return KIND_IDS(look).map(id => ({ id, atRest: floorOn(!isNeutralFill(fill)), value: `value-${look}`, step: stepOn(isNeutralFill(fill)) }));
        }));
        expect(failures(reads, cases)).toEqual([]);
      });

      test(`a Field's ghost Input reads on a fill like a ghost Input (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', ':is([data-testid^="phs-field-"], [data-testid^="phs-value-"][data-testid*="-ghost-primary-card.success"])');
        const look = `${scheme}-ghost-primary-card.success`;
        expect(failures(reads, [{ id: `field-${look}`, atRest: floorOn(true), value: `value-${look}`, step: stepOn(false) }])).toEqual([]);
      });

      // Pinned: an outline field paints its own background on a fill and a filled one its own fill,
      // so their placeholders already read there (outline 5.19:1 or more; filled 3.49:1 at rest on a
      // colour, 3.88:1 pressed). Kept here so the fix for the ghost fields leaves them as they are.
      test(`an outline or filled field's placeholder keeps reading on each filled Card at rest, under the pointer and pressed (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', ':is([data-testid*="-outline-"], [data-testid*="-filled-"])');
        const cases: Case[] = APPEARANCES.flatMap(fill => APPEARANCES.flatMap(appearance => [
          ...KIND_IDS(`${scheme}-outline-${appearance}-card.${fill}`).map(id => ({ id, atRest: MIN_CONTRAST })),
          ...KIND_IDS(`${scheme}-filled-${appearance}-card.${fill}`).map(id => ({
            id, atRest: floorOn(!isNeutralFill(appearance)),
            value: `value-${scheme}-filled-${appearance}-card.${fill}`, step: stepOn(isNeutralFill(appearance)),
          })),
        ]));
        expect(failures(reads, cases)).toEqual([]);
      });

      // A read-only outline or filled field paints the read-only gray, on a fill too, where text has
      // room for 4.5:1 (its value reaches 5.2:1 or more); a read-only ghost field on a fill paints the
      // fill's hover step, a colour where the fill is one.
      test(`a read-only field's placeholder reads on each filled Card (${scheme})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-fill-section', '[data-testid*=".readonly-"]');
        const cases: Case[] = APPEARANCES.flatMap(fill => READONLY_ON_FILL.flatMap(appearance => [
          ...KIND_IDS(`${scheme}-outline.readonly-${appearance}-card.${fill}`).map(id => ({ id, atRest: MIN_CONTRAST })),
          ...KIND_IDS(`${scheme}-filled.readonly-${appearance}-card.${fill}`).map(id => ({ id, atRest: MIN_CONTRAST })),
          ...KIND_IDS(`${scheme}-ghost.readonly-${appearance}-card.${fill}`).map(id => ({ id, atRest: floorOn(!isNeutralFill(fill)) })),
        ]));
        expect(failures(reads, cases)).toEqual([]);
      });
    }
  });

  test.describe('off a fill', () => {
    test.use({ sections: ['PlaceholderContrastFixtures', 'PlaceholderStateFixtures'] });

    const SURFACES = [['light', 'page', 'the light page'], ['light', 'card', 'a light Card'], ['dark', 'page', 'the dark page'], ['dark', 'card', 'a dark Card']] as const;
    for (const [scheme, surface, where] of SURFACES) {
      // At rest a ghost field paints nothing and its placeholder holds 4.5:1 on the page and a Card
      // (kept); under the pointer and pressed a status appearance paints a tint its placeholder was
      // not chosen for: 3.11:1 (warning, pressed) and 3.26:1 (info, pressed) on the dark page.
      test(`a ghost field's placeholder reads at rest, under the pointer and pressed, in every appearance (${where})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-state-section', '[data-testid*="-ghost-"]');
        const cases: Case[] = APPEARANCES.flatMap(appearance =>
          KIND_IDS(`${scheme}-ghost-${appearance}-${surface}`).map(id => ({ id, atRest: MIN_CONTRAST })));
        expect(failures(reads, cases)).toEqual([]);
      });

      test(`a ghost field's placeholder stays lighter than a value under the pointer and pressed, in every appearance (${where})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-state-section', '[data-testid*="-ghost-"]');
        const cases: Case[] = APPEARANCES.flatMap(appearance => {
          const look = `${scheme}-ghost-${appearance}-${surface}`;
          return KIND_IDS(look).map(id => ({ id, atRest: 0, value: `value-${look}`, step: stepOn(false), states: ['hover', 'pressed'] as const }));
        });
        expect(failures(reads, cases)).toEqual([]);
      });

      // The same mistake at rest: the placeholder of an outline or ghost field, read-only or not, is
      // the secondary text color whatever the field's appearance, and the value of a secondary field
      // is that color too (an empty field looked filled: 5.74:1 both on the light page), while a
      // tertiary value on the light page and an accent, tertiary or danger value on the dark page
      // was lighter than the placeholder (light tertiary: placeholder 5.74:1, value 5.66:1).
      test(`a field's placeholder stays lighter than its value at rest, in every variant and appearance, read-only too (${where})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-state-section', '');
        const cases: Case[] = APPEARANCES.flatMap(appearance => (['outline', 'ghost', 'filled', 'outline.readonly', 'ghost.readonly', 'filled.readonly'] as const).flatMap((variant) => {
          const look = `${scheme}-${variant}-${appearance}-${surface}`;
          const step = variant === 'filled' ? stepOn(isNeutralFill(appearance)) : stepOn(false);
          return KIND_IDS(look).map(id => ({ id, atRest: 0, value: `value-${look}`, step, states: ['rest'] as const }));
        }));
        expect(failures(reads, cases)).toEqual([]);
      });

      // Pinned: an outline field does not tint, and a filled field's placeholder holds on its own
      // hover and pressed steps (3.88:1 or more, the dark primary field pressed).
      test(`an outline or filled field's placeholder keeps reading under the pointer and pressed (${where})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-state-section', ':is([data-testid*="-outline-"], [data-testid*="-filled-"])');
        const cases: Case[] = APPEARANCES.flatMap(appearance => [
          ...KIND_IDS(`${scheme}-outline-${appearance}-${surface}`).map(id => ({ id, atRest: MIN_CONTRAST })),
          ...KIND_IDS(`${scheme}-filled-${appearance}-${surface}`).map(id => ({
            id, atRest: floorOn(!isNeutralFill(appearance)),
            value: `value-${scheme}-filled-${appearance}-${surface}`, step: stepOn(isNeutralFill(appearance)),
          })),
        ]);
        expect(failures(reads, cases)).toEqual([]);
      });

      // A read-only field paints the read-only gray in every variant, where text has room for 4.5:1.
      // A filled one kept the placeholder of its fill (80% of its text color into its background),
      // made for a colour fill: 3.52:1 on the gray (light tertiary).
      test(`a read-only field's placeholder reads on the read-only gray, in every variant and appearance (${where})`, async ({ page }) => {
        const reads = await readStates(page, 'placeholder-state-section', '[data-testid*=".readonly-"]');
        const cases: Case[] = APPEARANCES.flatMap(appearance => (['outline', 'ghost', 'filled'] as const).flatMap(variant =>
          KIND_IDS(`${scheme}-${variant}.readonly-${appearance}-${surface}`).map(id => ({ id, atRest: MIN_CONTRAST }))));
        expect(failures(reads, cases)).toEqual([]);
      });
    }
  });
});
