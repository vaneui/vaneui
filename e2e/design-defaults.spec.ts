import { test, expect, type Page, type Locator } from './base';
import { contrast, hue, over, type Rgba } from './color-vision';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({
  sections: [
    'checkbox-section', 'overlay-visual-section', 'tier2-section', 'form-controls-section',
    'QuickAdditionsFixtures', 'CompositionFixtures',
  ],
});

// The default look of 1.10: checks that need a real browser.
// - Checkbox, Radio and Switch take the pointer in a 24px area around a smaller box (up and down it
//   stops at the line the control sits on, so it adds nothing to a scroll box).
// - A focused text field draws its border in the focus color with a halo, an invalid one in the
//   danger color, instead of an outline outside the border; `noFocusVisible` turns both off.
// - With prefers-contrast: more, secondary and tertiary text reach 7:1 and surface borders 3:1, in
//   every appearance and with seed colors.
// - An outline status Alert shows its status: in its icon and title, or in the text of a plain message.

/**
 * Leaves only a copy of the control (with its wrapper and marks) on the page, in the middle of the
 * viewport: the fixture page keeps popups open in the top layer and packs controls close together,
 * and either would cover the area under test. The copy is a native input, so a click still toggles it.
 */
async function isolate(page: Page, id: string): Promise<Locator> {
  await page.evaluate((testId) => {
    const control = document.querySelector(`[data-testid="${testId}"]`)!;
    const stage = document.createElement('div');
    // a 24px line, as under a page with line-height 1.5: the area stops at the line it sits on
    stage.style.cssText = 'display:grid;place-content:center;height:100vh;line-height:1.5';
    stage.appendChild(control.parentElement!.cloneNode(true));
    document.body.replaceChildren(stage);
  }, id);
  return page.getByTestId(id);
}

/** How far from the control's center the hit area reaches up and down, read off the area itself:
 *  about 12px, or half the line the control sits on when that is shorter (1lh in the CSS). */
async function blockReach(control: Locator): Promise<[up: number, down: number]> {
  return control.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const own = getComputedStyle(el);
    const area = getComputedStyle(el, '::before');
    // the area is placed against the padding box, inside the border
    const top = box.top + parseFloat(own.borderTopWidth) + parseFloat(area.top);
    const bottom = box.bottom - parseFloat(own.borderBottomWidth) - parseFloat(area.bottom);
    const center = box.top + box.height / 2;
    return [center - top, bottom - center];
  });
}

/** Whether the top-most element `dx`, `dy` pixels from the control's center is the control. */
async function hitAt(control: Locator, dx: number, dy = 0): Promise<boolean> {
  return control.evaluate((el, [x, y]) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2 + x, r.top + r.height / 2 + y) === el;
  }, [dx, dy]);
}

test.describe('24px targets', () => {
  test.beforeEach(async ({ page, testPage }) => {
    await page.goto(testPage);
  });

  for (const id of ['checkbox-xs', 'checkbox-default', 'cc-radio-unselected']) {
    test(`${id}: a box under 24px takes clicks up to 12px from its center`, async ({ page }) => {
      const control = await isolate(page, id);
      const box = (await control.boundingBox())!;
      expect(box.width).toBeLessThan(24);
      // the area just inside 24px across belongs to the input, up and down to its line, and nothing
      // past 13px does
      const [up, down] = (await blockReach(control)).map(r => r - 0.5);
      for (const r of [up, down]) {
        expect(r).toBeGreaterThan(box.height / 2);
        expect(r).toBeLessThanOrEqual(12.5);
      }
      for (const [dx, dy] of [[0, 0], [-11.5, 0], [11.5, 0], [0, -up], [0, down]]) {
        expect([dx, dy, await hitAt(control, dx, dy)]).toEqual([dx, dy, true]);
      }
      expect(await hitAt(control, -14, 0)).toBe(false);
      // a click outside the visible box toggles it
      const before = await control.isChecked();
      await page.mouse.click(box.x - 3, box.y + box.height / 2);
      expect(await control.isChecked()).toBe(!before);
    });
  }

  test('a Switch track takes clicks up to 24px tall, and the knob lets the pointer through', async ({ page }) => {
    const control = await isolate(page, 'switch-xs');
    const box = (await control.boundingBox())!;
    expect(box.height).toBeLessThan(24);
    const [up, down] = (await blockReach(control)).map(r => r - 0.5);
    expect(up).toBeGreaterThan(box.height / 2);
    expect(down).toBeGreaterThan(box.height / 2);
    expect(await hitAt(control, 0, -up)).toBe(true);
    expect(await hitAt(control, 0, down)).toBe(true);
    // the knob sits over the track at its start: the point under it still belongs to the input
    expect(await hitAt(control, -box.width / 2 + box.height / 2, 0)).toBe(true);
    const before = await control.isChecked();
    // a click above the visible track, inside the area, toggles it
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 - up);
    expect(await control.isChecked()).toBe(!before);
  });

  test("a Checkbox's check mark does not block a click on its box", async ({ page }) => {
    const control = await isolate(page, 'checkbox-checked-filled');
    await expect(control).toBeChecked();
    const box = (await control.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(control).not.toBeChecked();
  });
});

test.describe('text field focus', () => {
  test.beforeEach(async ({ page, testPage }) => {
    await page.goto(testPage);
  });

  /** The control's box-shadow and its first color resolved to sRGB, next to `--token` resolved the same way. */
  async function focusShadow(control: Locator, token: string) {
    await control.focus();
    return control.evaluate((el, name) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgba = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).join(',');
      };
      const style = getComputedStyle(el);
      const first = style.boxShadow.match(/^((?:rgba?|oklch|oklab|lab|lch|color)\([^)]*\)|#[0-9a-f]+)/i)?.[1] ?? '';
      return {
        matches: el.matches(':focus-visible'),
        outline: style.outlineStyle,
        shadow: style.boxShadow,
        ring: rgba(first),
        token: rgba(style.getPropertyValue(name).trim()),
      };
    }, token);
  }

  test('a focused Input draws its edge in the focus color with a halo, and no outline', async ({ page }) => {
    const focus = await focusShadow(page.getByTestId('input-plain'), '--focus-color');
    expect(focus.matches).toBe(true);
    expect(focus.outline).toBe('none');
    expect(focus.shadow).toContain('inset');
    expect(focus.shadow).toMatch(/0px 0px 0px 3px/);
    expect(focus.ring).toBe(focus.token);
  });

  test('noFocusVisible turns the focus border and halo off', async ({ page }) => {
    const focus = await focusShadow(page.getByTestId('input-no-focus-visible'), '--focus-color');
    expect(focus.matches).toBe(true);
    expect(focus.shadow).not.toMatch(/0px 0px 0px 3px/);
    expect(focus.ring).not.toBe(focus.token);
  });

  test('a focused invalid Input keeps the danger color', async ({ page }) => {
    const plain = await focusShadow(page.getByTestId('input-plain'), '--focus-color');
    const invalid = await focusShadow(page.getByTestId('input-end-invalid'), '--vane-danger-ink');
    expect(invalid.outline).toBe('none');
    expect(invalid.ring).toBe(invalid.token);
    expect(invalid.ring).not.toBe(plain.ring);
  });
});

test.describe('more contrast', () => {
  /** Contrast of `--color-<text>` against `--color-<surface>` in a fresh element, light and dark. */
  async function contrastOf(page: Page, text: string, surface: string) {
    return page.evaluate(([fg, bg]) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgb = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
      };
      const luminance = (color: number[]) => {
        const [r, g, b] = color.map((channel) => {
          const c = channel / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const measure = (theme: string | null) => {
        const box = document.createElement('div');
        if (theme) box.dataset.theme = theme;
        box.style.color = `var(--color-${fg})`;
        box.style.backgroundColor = `var(--color-${bg})`;
        document.body.appendChild(box);
        const style = getComputedStyle(box);
        const [a, b] = [luminance(rgb(style.color)), luminance(rgb(style.backgroundColor))].sort((x, y) => y - x);
        box.remove();
        return (a + 0.05) / (b + 0.05);
      };
      return { root: measure(null), dark: measure('dark') };
    }, [text, surface]);
  }

  test('secondary and tertiary text reach 7:1 and borders 3:1 on the page, light and dark', async ({ page, testPage }) => {
    await page.goto(testPage);
    const normal = await contrastOf(page, 'text-secondary', 'bg-primary');
    await page.emulateMedia({ contrast: 'more' });
    for (const text of ['text-secondary', 'text-tertiary']) {
      const { root, dark } = await contrastOf(page, text, 'bg-primary');
      expect(root).toBeGreaterThanOrEqual(7);
      expect(dark).toBeGreaterThanOrEqual(7);
    }
    for (const border of ['border-primary', 'border-form', 'border-toggle', 'bg-toggle']) {
      const { root, dark } = await contrastOf(page, border, 'bg-primary');
      expect([border, root >= 3, dark >= 3]).toEqual([border, true, true]);
    }
    const more = await contrastOf(page, 'text-secondary', 'bg-primary');
    expect(more.root).toBeGreaterThan(normal.root);
    expect(more.dark).toBeGreaterThan(normal.dark);
  });
});

// A Card, an Accordion, a Popup and a Modal, and a Section or a layout box with `border`, draw their
// edge in the border color of their appearance. With more contrast only the neutral border color got
// stronger: a status Card's border read 1.44 to 1.92:1 on the light page and, in blue, 2.62 to 2.90:1
// in the dark scheme. The Alert, which has more surfaces to sit on, is in alert-tint.spec.ts.
test.describe('more contrast on the outline surfaces', () => {
  test.use({ sections: ['SurfaceBorderFixtures'] });

  const STATUS = ['accent', 'success', 'danger', 'warning', 'info'] as const;
  /** A seed for each status that leaves its border the least room: bright, near white, dark. */
  const SEEDS = { accent: '#facc15', success: '#f8fafc', danger: '#0f172a', warning: '#10b981', info: '#7c3aed' };

  type Edge = { border: Rgba; text: Rgba; width: number };
  /** The border and text color of every surface, by `<scheme>/<appearance>/<surface>`, and what the
   *  page and a primary Card paint in each scheme. */
  const edges = (page: Page) => page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (color: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    };
    const paint = (id: string) => rgba(getComputedStyle(document.querySelector(`[data-testid="surface-border-${id}"]`)!).backgroundColor);
    return {
      surfaces: Object.fromEntries(Array.from(document.querySelectorAll<HTMLElement>('[data-edge]')).map(el => {
        const style = getComputedStyle(el);
        return [el.dataset.edge!, { border: rgba(style.borderTopColor), text: rgba(style.color), width: parseFloat(style.borderTopWidth) }];
      })) as Record<string, Edge>,
      around: Object.fromEntries(['light', 'dark'].map(scheme => [scheme, { page: paint(`${scheme}-page`), card: paint(`${scheme}-card`) }])) as Record<string, Record<'page' | 'card', Rgba>>,
    };
  });
  const turn = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

  test('every border reaches 3:1 on the page and on a Card, light and dark, in the color of its status', async ({ page, testPage }) => {
    await page.goto(testPage);
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
    const normal = await edges(page);
    await page.emulateMedia({ contrast: 'more' });
    const more = await edges(page);
    await page.evaluate(seeds => {
      for (const [a, seed] of Object.entries(seeds)) document.documentElement.style.setProperty(`--seed-${a}`, seed);
    }, SEEDS);
    const seeded = await edges(page);
    // ten surfaces in eight appearances and two schemes, each with a border
    expect(Object.keys(more.surfaces)).toHaveLength(10 * 8 * 2);
    expect(Object.entries(more.surfaces).filter(([, { width }]) => !(width > 0)).map(([key]) => key)).toEqual([]);

    const wrong: string[] = [];
    for (const [look, { surfaces, around }] of Object.entries({ 'more contrast': more, seeded })) {
      for (const [key, { border, text }] of Object.entries(surfaces)) {
        const [scheme, appearance] = key.split('/');
        if (look === 'seeded' && !(appearance in SEEDS)) continue;
        for (const [name, surface] of Object.entries(around[scheme])) {
          const r = contrast(border, surface);
          if (r < 3) wrong.push(`${look} ${key}: ${r.toFixed(2)}:1 on the ${name}`);
        }
        if (look === 'seeded' || !(STATUS as readonly string[]).includes(appearance)) continue;
        // the hues the status has here: its border without more contrast, and its text
        const [is, own] = [hue(border), [normal.surfaces[key].border, text].map(hue).filter(h => h !== null)];
        if (is === null || !own.some(h => turn(is, h) <= 15)) wrong.push(`${look} ${key}: hue ${is?.toFixed(0) ?? 'none'}, not ${own.map(h => h.toFixed(0)).join(' or ')}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  // The focus color is a mid tone that a fill can match: in it an accent Divider or Table line on an
  // accent Card is the fill's own blue, 1.00:1. A Divider and a row line have the fill on both sides.
  // A Card's border has the fill outside and the Card's own surface inside, so its edge shows when the
  // border stands out from one of them. The fill alone would not hold: the border of an accent Card on
  // the accent fill is 1.00:1 on that fill in the light scheme, and 4.82:1 on the Card's own surface.
  test('a status Divider, Table line and Card border show straight on a filled Card, light and dark', async ({ page, testPage }) => {
    await page.emulateMedia({ contrast: 'more' });
    await page.goto(testPage);
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
    const lines = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgba = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data);
      };
      return Array.from(document.querySelectorAll<HTMLElement>('[data-fill-line]')).map(el => {
        const key = el.dataset.fillLine!;
        const style = getComputedStyle(el);
        // what is painted under the element, from the page up
        const under: number[][] = [];
        for (let n = el.parentElement; n; n = n.parentElement) under.unshift(rgba(getComputedStyle(n).backgroundColor));
        // a Divider is its background; a cell and a Card draw a border on theirs
        const [color, width, inside] = key.endsWith('/divider') ? [style.backgroundColor, style.height, 'transparent']
          : key.endsWith('/table') ? [style.borderBottomColor, style.borderBottomWidth, style.backgroundColor]
          : [style.borderTopColor, style.borderTopWidth, style.backgroundColor];
        return { key, color: rgba(color), width: parseFloat(width), inside: rgba(inside), under };
      });
    });
    // three lines in five status appearances on eight fills in two schemes, each drawn
    expect(lines).toHaveLength(3 * STATUS.length * 8 * 2);
    expect(lines.filter(({ width }) => !(width > 0)).map(({ key }) => key)).toEqual([]);

    const wrong: string[] = [];
    for (const { key, color, inside, under } of lines) {
      const fill = under.reduce((below, layer) => over(layer, below), [255, 255, 255, 255]);
      const surface = over(inside, fill);
      const line = over(color, surface);
      const [r, own] = [contrast(line, fill), contrast(line, surface)];
      if (Math.max(r, own) < 3) wrong.push(`${key}: ${r.toFixed(2)}:1 on the fill${key.endsWith('/card') ? `, ${own.toFixed(2)}:1 on the Card's own surface` : ''}`);
    }
    expect(wrong).toEqual([]);
  });
});

test.describe('outline Alert status cue', () => {
  test.beforeEach(async ({ page, testPage }) => {
    await page.goto(testPage);
  });

  const color = (locator: Locator) => locator.evaluate(el => getComputedStyle(el).color);

  test('a plain status message takes the status color, and a neutral one stays primary', async ({ page }) => {
    const neutral = await color(page.getByTestId('tier2-alert'));
    const status = await color(page.getByTestId('tier2-alert-polite'));
    const icon = await color(page.getByTestId('alert-status-icon-svg'));
    expect(status).not.toBe(neutral);
    expect(status).toBe(icon);
  });

  test('with an icon, the icon carries the status and the message stays primary', async ({ page }) => {
    const neutral = await color(page.getByTestId('tier2-alert'));
    const icon = await color(page.getByTestId('alert-status-icon-svg'));
    const text = await color(page.getByTestId('alert-status-icon-text'));
    expect(icon).not.toBe(neutral);
    expect(text).toBe(neutral);
  });
});
