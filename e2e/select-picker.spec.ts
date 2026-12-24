import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SelectPlacementFixtures', 'SelectInModalFixtures', 'form-controls-section'] });

// The picker's own box only exists under `appearance: base-select`, so the file skips elsewhere.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  const supported = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
  test.skip(!supported, 'engine keeps the OS-drawn picker; the @supports block never applies');
});

/** Union box of the laid-out options — the picker's own rect is not exposed to script. */
async function optionsBox(page: Page, testid: string) {
  return page.evaluate((id) => {
    const el = document.querySelector(`[data-testid="${id}"]`) as HTMLSelectElement;
    const rects = [...el.querySelectorAll('option')]
      .map((o) => o.getBoundingClientRect())
      .filter((r) => r.height > 0);
    const select = el.getBoundingClientRect();
    return {
      selectTop: select.top,
      selectBottom: select.bottom,
      top: Math.min(...rects.map((r) => r.top)),
      bottom: Math.max(...rects.map((r) => r.bottom)),
      spaceAbove: select.top,
      spaceBelow: innerHeight - select.bottom,
    };
  }, testid);
}

/** OKLCH lightness and chroma of a computed colour, converted in the page through sRGB. */
async function oklchOf(page: Page, color: string): Promise<[number, number]> {
  const [r, g, b] = await page.evaluate((color) => {
    const probe = document.createElement('span');
    probe.style.color = `color(from ${color} srgb r g b)`;
    document.body.append(probe);
    const m = getComputedStyle(probe).color.match(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)/)!;
    probe.remove();
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }, color);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [L, Math.hypot(a, bb)];
}

test.describe('Select picker placement', () => {
  // UA try-order is most-block-size: it took the roomier side, not the first side that fits
  test('opens below the field when the list fits below', async ({ page }) => {
    await page.locator('[data-testid="select-place-mid"]').click();

    const box = await optionsBox(page, 'select-place-mid');
    // guard the premise: this only proves anything while there IS room on both sides
    expect(box.spaceBelow).toBeGreaterThan(box.bottom - box.top);
    expect(box.spaceAbove).toBeGreaterThan(box.spaceBelow);
    expect(box.top).toBeGreaterThanOrEqual(box.selectBottom - 1);

    await page.keyboard.press('Escape');
  });

  test('still flips above when there is no room below', async ({ page }) => {
    await page.locator('[data-testid="select-place-bottom"]').click();

    const box = await optionsBox(page, 'select-place-bottom');
    expect(box.spaceBelow).toBeLessThan(box.bottom - box.top);
    expect(box.bottom).toBeLessThanOrEqual(box.selectTop + 1);

    await page.keyboard.press('Escape');
  });

  // U-2: with a little room below, the list squeezed in there (one option and a half, scrolling)
  // instead of opening above, where all five fit
  test('opens above when only a sliver of the list fits below', async ({ page }) => {
    await page.locator('[data-testid="select-place-low"]').click();

    const box = await optionsBox(page, 'select-place-low');
    const room = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="select-place-low"]') as HTMLSelectElement;
      const rects = [...el.querySelectorAll('option')].map((o) => o.getBoundingClientRect());
      return { count: rects.length };
    });
    // the premise: some room below, far less than the whole list
    expect(box.spaceBelow).toBeGreaterThan(20);
    expect(box.spaceBelow).toBeLessThan(box.bottom - box.top);
    expect(room.count).toBe(5);
    expect(box.bottom).toBeLessThanOrEqual(box.selectTop + 1);
    expect(box.top).toBeGreaterThanOrEqual(0);

    await page.keyboard.press('Escape');
  });

  test('a long list stays below when 12rem of it fits there', async ({ page }) => {
    await page.locator('[data-testid="select-place-long"]').click();

    const box = await optionsBox(page, 'select-place-long');
    expect(box.spaceBelow).toBeGreaterThan(192 + 16);
    expect(box.spaceAbove).toBeGreaterThan(box.spaceBelow);
    expect(box.top).toBeGreaterThanOrEqual(box.selectBottom - 1);

    await page.keyboard.press('Escape');
  });
});

// U-3: the browser closes the list after the key has gone through the page, so the Modal's own
// Escape handler saw it too and closed the dialog with everything typed in it
test.describe('Select picker in a Modal', () => {
  test('Escape closes the open list and leaves the dialog open; the next Escape closes the dialog', async ({ page }) => {
    await page.locator('[data-testid="sim-open"]').click();
    const modal = page.locator('[data-testid="sim-modal"]');
    await expect(modal).toBeVisible();
    await page.locator('[data-testid="sim-email"]').fill('someone@example.com');

    const role = page.locator('[data-testid="sim-role"]');
    await role.click();
    await expect.poll(() => role.evaluate((el) => el.matches(':open'))).toBe(true);

    await page.keyboard.press('Escape');
    await expect.poll(() => role.evaluate((el) => el.matches(':open'))).toBe(false);
    await expect(modal).toBeVisible();
    await expect(page.locator('[data-testid="sim-email"]')).toHaveValue('someone@example.com');

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });
});

test.describe('Select picker appearance', () => {
  // an option is a child of the field, so it inherits --bg-color/--text-color
  test('a filled Select paints a filled list', async ({ page }) => {
    const filled = page.locator('[data-testid="select-filled"]');
    const plain = page.locator('[data-testid="select-default"]');

    const filledOption = filled.locator('option[value="a"]');
    const plainOption = plain.locator('option[value="a"]');

    expect(await getStyle(filledOption, 'background-color'))
      .toBe(await getStyle(filled, 'background-color'));
    expect(await getStyle(filledOption, 'color')).toBe(await getStyle(filled, 'color'));

    // and it is genuinely a different list from the default one
    expect(await getStyle(filledOption, 'background-color'))
      .not.toBe(await getStyle(plainOption, 'background-color'));
  });

  test('the picker surface matches the field it belongs to', async ({ page }) => {
    const pickerBg = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate(
        (el) => getComputedStyle(el, '::picker(select)').backgroundColor,
      );

    expect(await pickerBg('select-filled')).toBe(
      await getStyle(page.locator('[data-testid="select-filled"]'), 'background-color'),
    );
    expect(await pickerBg('select-filled')).not.toBe(await pickerBg('select-default'));
  });

  // the picker is a pseudo-element, so the shape prop's class cannot reach it
  test('a sharp Select opens a sharp list', async ({ page }) => {
    const pickerRadius = (testid: string) =>
      page.locator(`[data-testid="${testid}"]`).evaluate(
        (el) => getComputedStyle(el, '::picker(select)').borderTopLeftRadius,
      );

    expect(await pickerRadius('select-sharp')).toBe('0px');
    expect(await getStyle(
      page.locator('[data-testid="select-sharp"] option').first(), 'border-top-left-radius',
    )).toBe('0px');

    // rounded is unchanged, and pill deliberately keeps it: the field's own radius is
    // effectively infinite and would swallow the option rows
    expect(parseFloat(await pickerRadius('select-rounded'))).toBeGreaterThan(0);
    expect(await pickerRadius('select-pill')).toBe(await pickerRadius('select-rounded'));
  });

  // 1.10.0 painted the highlighted option of an outline field in the list's own color (an outline
  // field does not tint on hover, and its options inherited that), so keyboard focus was invisible
  test('the option under the pointer or keyboard focus is tinted on an outline field', async ({ page }) => {
    const select = page.locator('[data-testid="select-default"]');
    const optionBg = (value: string) => getStyle(select.locator(`option[value="${value}"]`), 'background-color');
    const list = await select.evaluate((el) => getComputedStyle(el, '::picker(select)').backgroundColor);
    await select.click();
    // the picker opens with keyboard focus on the selected option
    expect(await optionBg('a')).not.toBe(list);
    await select.locator('option[value="b"]').hover();
    const hovered = await optionBg('b');
    expect(hovered).not.toBe(list);
    // the hover step every pressable part takes, in the tint of the field's appearance (primary,
    // so grey): 0.045 OKLCH lightness (+-0.006) darker than the list it sits on in the light
    // scheme, as a Menu item under the pointer
    const [listL] = await oklchOf(page, list);
    await expect.poll(async () => {
      const [L] = await oklchOf(page, await optionBg('b'));
      return Math.round(Math.abs(listL - L - 0.045) * 1000) / 1000;
    }, 'the hovered option is off the 0.045 step below the list by').toBeLessThanOrEqual(0.006);
    const [L, chroma] = await oklchOf(page, await optionBg('b'));
    expect(L, 'darker than the list').toBeLessThan(listL);
    expect(chroma, 'grey, the tint of a primary field').toBeLessThan(0.02);
    await page.keyboard.press('Escape');
  });

  // ghost resolves --bg-color to transparent, which would let the page show through the list
  test('a ghost Select falls back to an opaque surface', async ({ page }) => {
    const ghost = page.locator('[data-testid="select-ghost"]');
    expect(await getStyle(ghost, 'background-color')).toBe('rgba(0, 0, 0, 0)');

    const pickerBg = await ghost.evaluate(
      (el) => getComputedStyle(el, '::picker(select)').backgroundColor,
    );
    expect(pickerBg).not.toBe('rgba(0, 0, 0, 0)');
    expect(await getStyle(ghost.locator('option[value="a"]'), 'background-color'))
      .not.toBe('rgba(0, 0, 0, 0)');
  });

  // a placeholder pinned to --color-text-secondary sat at 1.58:1 on a filled list
  test('a disabled option stays legible on a filled list', async ({ page }) => {
    const placeholder = page.locator('[data-testid="select-filled"] option[value=""]');
    const enabled = page.locator('[data-testid="select-filled"] option[value="a"]');

    expect(await getStyle(placeholder, 'color')).not.toBe(await getStyle(enabled, 'color'));

    const contrast = await placeholder.evaluate((el) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d')!;
      const toRgb = (c: string): [number, number, number] => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };
      const lum = ([r, g, b]: [number, number, number]) =>
        [r, g, b]
          .map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          })
          .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
      const fg = lum(toRgb(getComputedStyle(el).color));
      const bg = lum(toRgb(getComputedStyle(el.parentElement!).backgroundColor));
      return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
    });
    expect(contrast).toBeGreaterThan(2.5);
  });
});

// ── an option under the pointer and pressed ─────────────────────────────────────────────────────
// The open list of a Select is a list of choices like a Menu, and a MenuItem paints a pressed step
// beyond its hover step (2026-12). An option tinted under the pointer and painted that tint again
// while pressed, so the press showed nothing. Like every control that tints: pressed, an option
// paints a step at least 1.06:1 past its hover paint, further from its rest paint (darker after
// darker, lighter after lighter), and its text keeps 4.5:1 on both. A disabled option paints
// neither. Read in every appearance and variant (SelectOptionStepFixtures), on the light page, the
// dark page and a dark Card, with `:hover` and then `:hover` and `:active` forced on an option of
// the open list (Chromium: the forced states come from the DevTools protocol).

const MIN_PRESS_STEP = 1.06;
const OPTION_TEXT = 4.5;
const OPTION_SURFACES = ['light', 'dark', 'raised'] as const;
const OPTION_VARIANTS = ['outline', 'filled', 'ghost'] as const;
const OPTION_APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'] as const;

type Paint = { paint: number[]; ink: number[] };

/** The paint of an option of the open list and its text over it: the option's background over the
 *  list's (`::picker(select)`) over the surface around the field, as the colors resolve. */
async function optionPaint(page: Page, id: string, value: string): Promise<Paint> {
  return page.getByTestId(id).locator(`option[value="${value}"]`).evaluate((option) => {
    for (const animation of option.getAnimations()) animation.finish();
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
    const select = option.closest('select')!;
    const layers = [toRgba(getComputedStyle(option).backgroundColor), toRgba(getComputedStyle(select, '::picker(select)').backgroundColor)];
    for (let at: Element | null = select.parentElement; at; at = at.parentElement) {
      const bg = toRgba(getComputedStyle(at).backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    const paint = layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255, 1]);
    const ink = over(toRgba(getComputedStyle(option).color), paint);
    return { paint: paint.slice(0, 3).map(Math.round), ink: ink.slice(0, 3).map(Math.round) };
  }, value);
}

const luminance = ([r, g, b]: number[]) => {
  const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};
const rgb = (c: number[]) => `rgb(${c.join(', ')})`;

test.describe('An option of the open list under the pointer and pressed', () => {
  test.use({ sections: ['SelectOptionStepFixtures'] });

  for (const surface of OPTION_SURFACES) {
    for (const variant of OPTION_VARIANTS) {
      test(`paints a pressed step beyond its hover, its text at 4.5:1 on each (${variant}, ${surface})`, async ({ page, browserName }) => {
        test.skip(browserName !== 'chromium', 'the states are forced through the DevTools protocol');
        await page.addStyleTag({ content: '*, ::before, ::after, ::picker(select) { transition: none !important; animation: none !important; }' });
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('DOM.enable');
        await cdp.send('CSS.enable');
        const failures: string[] = [];
        for (const appearance of OPTION_APPEARANCES) {
          const id = `sos-${surface}-${variant}-${appearance}`;
          const select = page.getByTestId(id);
          await select.scrollIntoViewIfNeeded();
          await select.click();
          await expect.poll(() => select.evaluate(el => el.matches(':open')), `${id} opens its list`).toBe(true);
          const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
          const read = async (value: string) => {
            const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-testid="${id}"] option[value="${value}"]` });
            const rest = await optionPaint(page, id, value);
            await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover'] });
            const hover = await optionPaint(page, id, value);
            await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['hover', 'active'] });
            const pressed = await optionPaint(page, id, value);
            await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
            return { rest, hover, pressed };
          };
          // "b" is neither the selected option nor the one the list opens with keyboard focus on
          const { rest, hover, pressed } = await read('b');
          const paints = `rest ${rgb(rest.paint)}, hover ${rgb(hover.paint)}, pressed ${rgb(pressed.paint)}`;
          if (rgb(hover.paint) === rgb(rest.paint)) failures.push(`${id}: no hover tint (${paints})`);
          for (const [state, seen] of [['hover', hover], ['pressed', pressed]] as const) {
            const r = ratio(seen.ink, seen.paint);
            if (r < OPTION_TEXT) failures.push(`${id}: text ${state} ${r}:1, ${rgb(seen.ink)} on ${rgb(seen.paint)}`);
          }
          const towards = Math.sign(luminance(hover.paint) - luminance(rest.paint));
          const sameWay = Math.sign(luminance(pressed.paint) - luminance(hover.paint)) === towards;
          const step = ratio(hover.paint, pressed.paint);
          if (!sameWay || step < MIN_PRESS_STEP) {
            const what = rgb(pressed.paint) === rgb(hover.paint) ? 'the hover paint' : rgb(pressed.paint) === rgb(rest.paint) ? 'the rest paint' : sameWay ? `${step}:1 past the hover` : 'a step back towards rest';
            failures.push(`${id}: pressed paints ${what} (${paints})`);
          }
          // a disabled option takes no choice: no tint under the pointer, none pressed
          const off = await read('x');
          if (rgb(off.hover.paint) !== rgb(off.rest.paint) || rgb(off.pressed.paint) !== rgb(off.rest.paint)) {
            failures.push(`${id}: the disabled option paints rest ${rgb(off.rest.paint)}, hover ${rgb(off.hover.paint)}, pressed ${rgb(off.pressed.paint)}`);
          }
          await page.keyboard.press('Escape');
          await expect.poll(() => select.evaluate(el => el.matches(':open')), `${id} closes its list`).toBe(false);
        }
        await cdp.detach();
        expect(failures).toEqual([]);
      });
    }
  }
});
