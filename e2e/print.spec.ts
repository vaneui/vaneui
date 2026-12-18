import { test, expect, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PrintFixtures'] });

// Print. Paper is white, and a browser leaves out background colors unless an element asks for
// them with `print-color-adjust: exact` (the "background graphics" box is off by default). Two
// things went wrong on paper. A dark page printed its light text on white paper (2.4:1). And what
// the library draws with a background lost its meaning: a checked Checkbox or Switch printed as
// an empty box with a white check on white, a Progress printed nothing, a selected segment looked
// like the others, and a filled Button, Badge, Card or Alert printed its white text on white.
//
// The checks read the printed model from the computed styles under print media: a background
// prints only where `print-color-adjust` is `exact`, and everything else sits on white paper.
// Text must reach 4.5:1 on what prints under it; the box of a checked toggle and a Progress value
// 3:1 (the WCAG minimum for the parts that show a state).

const SCHEMES = ['light', 'dark'] as const;
const PAPER = 'rgb(255, 255, 255)';

type Printed = {
  /** text color against the background that prints under it */
  text: Record<string, number>;
  /** a state drawn with a background: does it print, how it stands out from what is under it, and
   *  how far it has to (3:1, or less for a surface that is as quiet on screen) */
  states: Record<string, { prints: boolean; contrast: number; min?: number }>;
};

/** Reads the printed model of one fixture page (`print-light-page` or `print-dark-page`). */
async function printed(page: Page, scheme: string): Promise<Printed> {
  return page.evaluate(({ scheme, paper }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    type Rgba = [number, number, number, number];
    // a canvas resolves any CSS color (oklch, color-mix, light-dark) to sRGB bytes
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
    const luminance = ([r, g, b]: Rgba) => {
      const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const contrast = (a: Rgba, b: Rgba) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    };
    /** The background of an element as it prints: nothing unless print-color-adjust is exact. */
    const ownPrinted = (el: Element, pseudo?: string): Rgba | null => {
      const cs = getComputedStyle(el, pseudo);
      const bg = toRgba(cs.backgroundColor);
      return bg[3] > 0 && cs.printColorAdjust === 'exact' ? bg : null;
    };
    /** What prints under an element: the nearest printed background around it, else white paper. */
    const under = (el: Element | null): Rgba => {
      const layers: Rgba[] = [];
      for (let node = el; node; node = node.parentElement) {
        const bg = ownPrinted(node);
        if (bg) { layers.push(bg); if (bg[3] >= 1) break; }
      }
      return layers.reduceRight<Rgba>((base, layer) => over(layer, base), toRgba(paper));
    };
    const byId = (name: string) => document.querySelector(`[data-testid="print-${scheme}-${name}"]`)!;
    /** The element that paints the text of a fixture: its text run when it has one. */
    const inked = (el: Element) => el.querySelector('.vane-text-run') ?? el;

    const text: Printed['text'] = {};
    for (const name of ['title', 'text', 'text-secondary', 'link', 'th', 'td', 'card-text', 'card-filled-text', 'alert-filled-text', 'button-filled', 'badge-filled']) {
      const el = inked(byId(name));
      const background = under(el);
      text[name] = contrast(over(toRgba(getComputedStyle(el).color), background), background);
    }

    const states: Printed['states'] = {};
    const state = (name: string, el: Element, pseudo?: string) => {
      const own = ownPrinted(el, pseudo);
      const background = under(pseudo ? el : el.parentElement);
      states[name] = { prints: !!own, contrast: own ? contrast(over(own, background), background) : 1 };
    };
    // a checked box or track: its fill shows the state
    for (const name of ['checkbox', 'checkbox-indeterminate', 'radio', 'switch']) state(name, byId(name));
    // the knob of a Switch, against the track it sits on
    for (const name of ['switch', 'switch-off']) {
      const thumb = byId(name).parentElement!.querySelector('.vane-switch-thumb')!;
      const own = ownPrinted(thumb);
      const track = under(byId(name));
      states[`${name} knob`] = { prints: !!own, contrast: own ? contrast(over(own, track), track) : 1 };
    }
    // the value of a Progress
    {
      const fill = byId('progress').querySelector('.vane-progress-fill')!;
      state('progress value', fill);
    }
    // a status dot, drawn in the Badge's ::before
    state('badge dot', byId('badge-dot'), '::before');
    // the selected segment: its own surface or the control's sliding one
    {
      // the selected surface is as light as the track on screen (a raised step with a shadow),
      // so on paper it has to print and differ from the track, not reach 3:1
      const segment = byId('segment').closest('label') ?? byId('segment');
      const control = segment.closest('.vane-segmented-control')!;
      const own = ownPrinted(segment) ?? ownPrinted(control, '::before');
      const track = under(control);
      states['selected segment'] = { prints: !!own, contrast: own ? contrast(over(own, track), track) : 1, min: 1.05 };
    }
    return { text, states };
  }, { scheme, paper: PAPER });
}

function failures({ text, states }: Printed, where: string): string[] {
  return [
    ...Object.entries(text).filter(([, c]) => c < 4.5).map(([name, c]) => `${where} ${name} text: ${c}:1`),
    ...Object.entries(states).filter(([, s]) => !s.prints || s.contrast < (s.min ?? 3))
      .map(([name, s]) => `${where} ${name}: ${s.prints ? `${s.contrast}:1` : 'does not print'}`),
  ];
}

test.describe('print', () => {
  test.beforeEach(async ({ page, testPage }) => {
    // a printout is laid out at once, with no transitions: load the page in print media and stop
    // them, so the colors read are the end ones, not a step of a color transition
    await page.emulateMedia({ media: 'print' });
    await page.goto(testPage);
    await page.waitForSelector('[data-testid="print-dark-page"]');
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  });

  for (const scheme of SCHEMES) {
    test(`a ${scheme} region prints readable text and every state`, async ({ page }) => {
      expect(failures(await printed(page, scheme), `${scheme} region`)).toEqual([]);
    });
  }

  test('a page with data-theme="dark" on <html> prints readable text and every state', async ({ page }) => {
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    expect(failures(await printed(page, 'light'), 'dark page')).toEqual([]);
  });

  test('a dark page prints in the light scheme', async ({ page }) => {
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const schemes = await page.evaluate(() => [
      getComputedStyle(document.documentElement).colorScheme,
      getComputedStyle(document.querySelector('[data-testid="print-dark-page"]')!).colorScheme,
    ]);
    expect(schemes).toEqual(['light', 'light']);
  });

  test('the screen keeps the dark scheme', async ({ page }) => {
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');
  });
});
