import { test, expect, getStyle, getBg, getColor, getFontSize, isVisibleColor, TRANSPARENT, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['QuickAdditionsFixtures'] });

// Avatar, AvatarGroup, Breadcrumb, field sections and the small props (fixtures:
// QuickAdditionsFixtures in e2e/fixtures/test-fixtures.tsx).

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="quick-additions-section"]');
});

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error('element has no box');
  return rect;
};

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));

test.describe('Avatar', () => {
  test('is a square box that grows strictly from xs to xl, initials with it', async ({ page }) => {
    const widths: number[] = [];
    const fonts: number[] = [];
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const avatar = page.getByTestId(`avatar-${size}`);
      const rect = await box(avatar);
      expect(Math.abs(rect.width - rect.height)).toBeLessThan(0.5);
      widths.push(rect.width);
      fonts.push(await getFontSize(avatar));
    }
    for (let i = 1; i < widths.length; i++) {
      expect(widths[i]).toBeGreaterThan(widths[i - 1]);
      expect(fonts[i]).toBeGreaterThanOrEqual(fonts[i - 1]);
    }
    // as tall as a Button, an Input or a NavLink of the same size
    expect(widths).toEqual([24, 32, 36, 40, 48]);
    // one or two letters on the 2px grid, never under 11px
    expect(fonts).toEqual([11, 12, 14, 16, 18]);
  });

  test('is a circle by default and takes a size-driven radius when rounded', async ({ page }) => {
    const circle = page.getByTestId('avatar-md');
    expect(await px(circle, 'border-top-left-radius')).toBeGreaterThanOrEqual(20);
    const rounded = page.getByTestId('avatar-rounded');
    const radius = await px(rounded, 'border-top-left-radius');
    expect(radius).toBeGreaterThan(0);
    expect(radius).toBeLessThan(20);
  });

  test('paints a visible neutral circle without an edge', async ({ page }) => {
    const avatar = page.getByTestId('avatar-md');
    expect(isVisibleColor(await getBg(avatar))).toBe(true);
    expect(await px(avatar, 'border-top-width')).toBe(0);
  });

  // A primary outline Avatar is painted in the page color with no border, so its initials floated
  // with no shape around them, and two in a group read as one word (U-17).
  test('shows its shape in the primary appearance, on a light and a dark page', async ({ page }) => {
    for (const scheme of ['light', 'dark']) {
      const avatar = page.getByTestId(`avatar-primary-${scheme}`);
      const surface = await getBg(page.getByTestId(`avatar-primary-${scheme}-surface`));
      const fill = await getBg(avatar);
      const shadow = await getStyle(avatar, 'box-shadow');
      const edge = shadow === 'none' ? surface : shadow.slice(0, shadow.indexOf(')') + 1);
      expect([scheme, fill !== surface || edge !== surface]).toEqual([scheme, true]);
    }
  });

  test('fills the circle with the image', async ({ page }) => {
    const avatar = page.getByTestId('avatar-image');
    const img = avatar.locator('img');
    await expect(img).toHaveJSProperty('complete', true);
    expect(await getStyle(img, 'object-fit')).toBe('cover');
    const outer = await box(avatar);
    const inner = await box(img);
    expect(inner.width).toBeGreaterThan(outer.width - 3);
  });

  test('sets its letters in the sans font, not the font of the page around it', async ({ page }) => {
    const [own, sans, around] = await page.getByTestId('avatar-serif').evaluate((el) => {
      const probe = document.createElement('span');
      probe.style.fontFamily = 'var(--font-sans)';
      el.parentElement!.appendChild(probe);
      const fonts = [getComputedStyle(el).fontFamily, getComputedStyle(probe).fontFamily, getComputedStyle(el.parentElement!).fontFamily];
      probe.remove();
      return fonts;
    });
    expect(own).toBe(sans);
    expect(own).not.toBe(around);
  });
});

test.describe('AvatarGroup', () => {
  test('overlaps its avatars and rings each one in the surface color', async ({ page }) => {
    const first = await box(page.getByTestId('avatar-group-first'));
    const second = await box(page.getByTestId('avatar-group-second'));
    expect(second.x).toBeLessThan(first.x + first.width);
    expect(await px(page.getByTestId('avatar-group-second'), 'outline-width')).toBeGreaterThan(0);
  });

  test('counts the hidden avatars in one avatar of the same size', async ({ page }) => {
    const group = page.getByTestId('avatar-group');
    const avatars = group.locator('.vane-avatar');
    await expect(avatars).toHaveCount(3);
    await expect(avatars.nth(2)).toHaveText('+1');
    const counted = await box(avatars.nth(2));
    const first = await box(avatars.nth(0));
    expect(counted.width).toBe(first.width);
  });

  test('keeps a long count inside its circle and names it for the people it stands for', async ({ page }) => {
    for (const size of ['xs', 'md']) {
      const counted = page.getByTestId(`avatar-group-many-${size}`).locator('.vane-avatar').last();
      await expect(counted).toHaveText('+1247');
      await expect(counted).toHaveAttribute('role', 'img');
      await expect(counted).toHaveAttribute('aria-label', '1247 more');
      const [text, circle] = await counted.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        const c = el.getBoundingClientRect();
        return [{ left: t.left, right: t.right }, { left: c.left, right: c.right, width: c.width }];
      });
      // a tenth of the circle free on each side, so the count stays clear of the curve
      expect(text.left - circle.left).toBeGreaterThan(circle.width * 0.1);
      expect(circle.right - text.right).toBeGreaterThan(circle.width * 0.1);
    }
  });

  test('overlaps each avatar by a quarter of its size in every direction', async ({ page }) => {
    for (const direction of ['rowReverse', 'column', 'columnReverse']) {
      const avatars = page.getByTestId(`avatar-group-${direction}`).locator('.vane-avatar');
      const rects = await avatars.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON() as DOMRect));
      const vertical = direction !== 'rowReverse';
      const start = (r: DOMRect) => (vertical ? r.top : r.left);
      const end = (r: DOMRect) => (vertical ? r.bottom : r.right);
      const along = [...rects].sort((a, b) => start(a) - start(b));
      for (let i = 1; i < along.length; i++) {
        expect(end(along[i - 1]) - start(along[i]), direction).toBeCloseTo(along[i].width * 0.25, 0);
      }
    }
  });

  test('centers the initials of every avatar in its circle, also where the next one covers it', async ({ page }) => {
    for (const id of ['avatar-group-many-xs', 'avatar-group-many-md', 'avatar-group-rowReverse']) {
      const offsets = await page.getByTestId(id).locator('.vane-avatar').evaluateAll(els => els.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const circle = el.getBoundingClientRect();
        return (text.left + text.right) / 2 - (circle.left + circle.right) / 2;
      }));
      for (const offset of offsets) expect(Math.abs(offset), id).toBeLessThan(1);
    }
  });

});

test.describe('Breadcrumb', () => {
  test('lays the trail out in a row with no list markers', async ({ page }) => {
    const list = page.getByTestId('breadcrumb').locator('ol');
    expect(await getStyle(list, 'display')).toBe('flex');
    expect(await getStyle(list, 'list-style-type')).toBe('none');
    expect(await px(list, 'padding-left')).toBe(0);
    const link = await box(page.getByTestId('breadcrumb-link'));
    const current = await box(page.getByTestId('breadcrumb-current'));
    expect(Math.abs(link.y + link.height / 2 - (current.y + current.height / 2))).toBeLessThan(1);
  });

  test('draws the separator at the text size and mutes it', async ({ page }) => {
    const nav = page.getByTestId('breadcrumb');
    const separator = nav.locator('.vane-breadcrumb-separator').first();
    const svg = await box(separator.locator('svg'));
    const fontSize = await getFontSize(nav);
    expect(Math.abs(svg.width - fontSize)).toBeLessThan(1);
    expect(await getColor(separator)).not.toBe(await getColor(page.getByTestId('breadcrumb-current')));
  });

  test('sets the current page apart from the links', async ({ page }) => {
    expect(await getColor(page.getByTestId('breadcrumb-current')))
      .not.toBe(await getColor(page.getByTestId('breadcrumb-link')));
  });

  test('wraps a long item inside a narrow Card and keeps short items whole', async ({ page }) => {
    const card = page.getByTestId('breadcrumb-long-box');
    const scroll = await card.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(scroll.scroll).toBeLessThanOrEqual(scroll.client);
    const inner = await card.evaluate(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { left: r.left + parseFloat(s.paddingLeft), right: r.right - parseFloat(s.paddingRight) };
    });
    const first = await box(page.getByTestId('breadcrumb-long-first'));
    const second = await box(page.getByTestId('breadcrumb-long-second'));
    const last = await box(page.getByTestId('breadcrumb-long-last'));
    expect(last.x).toBeGreaterThanOrEqual(inner.left - 0.5);
    expect(last.x + last.width).toBeLessThanOrEqual(inner.right + 0.5);
    // the long item takes two lines or more; the short ones one line each, side by side
    expect(last.height).toBeGreaterThan(first.height * 1.5);
    expect(second.height).toBeCloseTo(first.height, 0);
    expect(Math.abs(second.y - first.y)).toBeLessThan(1);
  });
});

test.describe('Input and Select sections', () => {
  const sectionOf = (field: Locator, side: 'start' | 'end') =>
    field.locator(`xpath=../*[contains(concat(" ", @class, " "), " vane-input-section ")][@data-side="${side}"]`);

  test('keep the field the height of a plain field and center the section on it', async ({ page }) => {
    const plain = await box(page.getByTestId('input-plain'));
    const input = page.getByTestId('input-start-icon');
    const field = await box(input);
    expect(Math.abs(field.height - plain.height)).toBeLessThan(0.5);
    const icon = await box(sectionOf(input, 'start').locator('svg'));
    expect(Math.abs(icon.y + icon.height / 2 - (field.y + field.height / 2))).toBeLessThan(1);
    // the icon of a Button of the field's size (14 / 16 / 16 / 16 / 20px): 16px on the sm field,
    // and on the lg one
    expect(Math.abs(icon.height - 16)).toBeLessThan(1);
    const lgIcon = await box(sectionOf(page.getByTestId('input-lg-start-icon'), 'start').locator('svg'));
    expect(Math.abs(lgIcon.height - 16)).toBeLessThan(1);
  });

  test('start the text after a start section, however wide it is', async ({ page }) => {
    for (const id of ['input-start-icon', 'input-start-text', 'input-lg-start-icon']) {
      const input = page.getByTestId(id);
      const field = await box(input);
      const section = await box(sectionOf(input, 'start'));
      const textStart = field.x + await px(input, 'padding-left');
      expect(textStart).toBeGreaterThan(section.x + section.width);
      // the section box starts at the field edge and insets its content
      expect(Math.abs(section.x - field.x)).toBeLessThan(0.5);
      expect(await px(sectionOf(input, 'start'), 'padding-left')).toBeGreaterThan(0);
    }
    const plainPadding = await px(page.getByTestId('input-plain'), 'padding-left');
    expect(await px(page.getByTestId('input-start-text'), 'padding-left'))
      .toBeGreaterThan(await px(page.getByTestId('input-start-icon'), 'padding-left'));
    expect(await px(page.getByTestId('input-start-icon'), 'padding-left')).toBeGreaterThan(plainPadding);
  });

  test('end the text before an end section', async ({ page }) => {
    const input = page.getByTestId('input-end-text');
    const field = await box(input);
    const section = await box(sectionOf(input, 'end'));
    const textEnd = field.x + field.width - await px(input, 'padding-right');
    expect(textEnd).toBeLessThan(section.x);
    expect(Math.abs(section.x + section.width - (field.x + field.width))).toBeLessThan(0.5);
  });

  test('keep the error icon clear of an end section and of the text', async ({ page }) => {
    const input = page.getByTestId('input-end-invalid');
    const field = await box(input);
    const section = await box(sectionOf(input, 'end'));
    const icon = await box(input.locator('xpath=../*[contains(@class, "vane-input-error-icon")]').locator('svg'));
    expect(icon.x + icon.width).toBeLessThan(section.x);
    const textEnd = field.x + field.width - await px(input, 'padding-right');
    expect(textEnd).toBeLessThanOrEqual(icon.x);
  });

  test('put the width on the wrapper, so the section stays at the field edge', async ({ page }) => {
    const input = page.getByTestId('input-start-narrow');
    const field = await box(input);
    expect(Math.abs(field.width - 160)).toBeLessThan(0.5);
    const section = await box(sectionOf(input, 'start'));
    expect(section.x - field.x).toBeLessThan(field.width / 4);
  });

  test('grow a sectioned Input and a Select with flex1 like a plain field beside them', async ({ page }) => {
    for (const [field, plain] of [['input-start-flex1', 'input-plain-flex1'], ['select-flex1', 'input-next-to-select-flex1']]) {
      const wrapper = page.getByTestId(field).locator('xpath=..');
      const grown = await box(wrapper);
      const other = page.getByTestId(plain);
      // flex: 1 1 0% shares the free space evenly, so the plain field, whose basis is its own
      // padding and border, ends up wider by exactly those (without the fix: 600px apart)
      const inset = await px(other, 'padding-left') + await px(other, 'padding-right')
        + await px(other, 'border-left-width') + await px(other, 'border-right-width');
      expect(Math.abs(grown.width - ((await box(other)).width - inset))).toBeLessThan(1);
      expect(Math.abs((await box(page.getByTestId(field))).width - grown.width)).toBeLessThan(0.5);
    }
  });

  test('start a Select after its section, with the chevron still at the end', async ({ page }) => {
    const select = page.getByTestId('select-start');
    const field = await box(select);
    const section = await box(sectionOf(select, 'start'));
    expect(field.x + await px(select, 'padding-left')).toBeGreaterThan(section.x + section.width);
    const chevron = await box(select.locator('xpath=../*[contains(@class, "vane-select-chevron")]'));
    expect(chevron.x).toBeGreaterThan(field.x + field.width / 2);
  });
});

test.describe('Textarea resize and autosize', () => {
  test('resizes vertically by default and not at all with resizeNone', async ({ page }) => {
    expect(await getStyle(page.getByTestId('textarea-resize-default'), 'resize')).toBe('vertical');
    expect(await getStyle(page.getByTestId('textarea-resize-none'), 'resize')).toBe('none');
  });

  test('grows an autosize textarea with its text and drops the handle', async ({ page }) => {
    const textarea = page.getByTestId('textarea-autosize');
    expect(await getStyle(textarea, 'resize')).toBe('none');
    const before = (await box(textarea)).height;
    await textarea.fill('one\ntwo\nthree\nfour\nfive');
    const after = (await box(textarea)).height;
    expect(after).toBeGreaterThan(before * 2);
  });
});

test.describe('Table striped and hoverable', () => {
  test('tints every other body row', async ({ page }) => {
    expect(await getBg(page.getByTestId('table-striped-row-1'))).toBe(TRANSPARENT);
    expect(isVisibleColor(await getBg(page.getByTestId('table-striped-row-2')))).toBe(true);
    expect(await getBg(page.getByTestId('table-striped-row-3'))).toBe(TRANSPARENT);
  });

  test('tints a row under the pointer', async ({ page }) => {
    const row = page.getByTestId('table-striped-row-3');
    await row.hover();
    expect(isVisibleColor(await getBg(row))).toBe(true);
  });

  /** How far a row's background moves the lightness (OKLab L) of what is painted behind it, and
   *  the contrast of the row's text on it */
  const rowTint = (row: Locator) => row.evaluate((el) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    const paint = (...colors: string[]) => {
      ctx.clearRect(0, 0, 1, 1);
      for (const color of colors) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
      }
      return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    const linear = (rgb: number[]) => rgb.map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const lightness = (rgb: number[]) => {
      const [r, g, b] = linear(rgb);
      const l = Math.cbrt(0.4122214708 * r + 0.5363711680 * g + 0.0514459244 * b);
      const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
      const s = Math.cbrt(0.0883024619 * r + 0.2817104540 * g + 0.6299787602 * b);
      return 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    };
    const luminance = (rgb: number[]) => linear(rgb).reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
    let surface = 'rgb(255, 255, 255)';
    for (let node = el.parentElement; node; node = node.parentElement) {
      const bg = getComputedStyle(node).backgroundColor;
      if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { surface = bg; break; }
    }
    const behind = paint(surface);
    const row = paint(surface, getComputedStyle(el).backgroundColor);
    const text = paint(surface, getComputedStyle(el).backgroundColor, getComputedStyle(el).color);
    const [a, b] = [luminance(text), luminance(row)];
    return {
      step: Math.abs(lightness(row) - lightness(behind)),
      contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    };
  });

  test('on a filled table the stripe and the hover show as clearly as on a plain table, the text stays readable', async ({ page }) => {
    // 4% of the text color on a danger fill stepped a sixth as far as a plain stripe
    const plainStripe = await rowTint(page.getByTestId('table-striped-row-2'));
    const filledStripe = await rowTint(page.getByTestId('table-striped-filled-row-2'));
    expect(plainStripe.step).toBeGreaterThan(0.02);
    expect(filledStripe.step).toBeGreaterThanOrEqual(plainStripe.step);
    expect(filledStripe.contrast).toBeGreaterThanOrEqual(4.5);

    const plainRow = page.getByTestId('table-striped-row-3');
    await plainRow.hover();
    const plainHover = await rowTint(plainRow);
    const filledRow = page.getByTestId('table-striped-filled-row-3');
    await filledRow.hover();
    const filledHover = await rowTint(filledRow);
    // both rows take the one light hover step, 0.045 OKLCH L from what they rest on (+-0.006)
    expect(Math.abs(plainHover.step - 0.045)).toBeLessThanOrEqual(0.006);
    expect(Math.abs(filledHover.step - 0.045)).toBeLessThanOrEqual(0.006);
    expect(Math.abs(filledHover.step - plainHover.step)).toBeLessThanOrEqual(0.006);
    expect(filledHover.contrast).toBeGreaterThanOrEqual(4.5);
  });

  test('a table that is not filled takes the stripe and hover steps of the fill it sits on', async ({ page }) => {
    // a 4% tint of the white text on the danger Card stepped half as far as a plain stripe
    const plainStripe = await rowTint(page.getByTestId('table-striped-row-2'));
    const onFill = await rowTint(page.getByTestId('table-on-fill-row-2'));
    expect(onFill.step).toBeGreaterThanOrEqual(plainStripe.step);
    expect(onFill.contrast).toBeGreaterThanOrEqual(4.5);
    expect(await getBg(page.getByTestId('table-on-fill-row-2')))
      .toBe(await getBg(page.getByTestId('table-striped-filled-row-2')));

    const row = page.getByTestId('table-on-fill-row-3');
    await row.hover();
    const hover = await rowTint(row);
    const plainRow = page.getByTestId('table-striped-row-3');
    await plainRow.hover();
    const plainHover = await rowTint(plainRow);
    // the fill's hover step is the one light hover step, 0.045 OKLCH L (+-0.006), so the row on the
    // fill and the plain row on the page step the same, within that tolerance
    expect(Math.abs(hover.step - 0.045)).toBeLessThanOrEqual(0.006);
    expect(Math.abs(plainHover.step - 0.045)).toBeLessThanOrEqual(0.006);
    expect(Math.abs(hover.step - plainHover.step)).toBeLessThanOrEqual(0.006);
    expect(hover.contrast).toBeGreaterThanOrEqual(4.5);

    // an outline Card inside the fill is a surface of its own: the plain tint again
    expect(await getBg(page.getByTestId('table-in-outline-row-2'))).toMatch(/\/ 0\.04\)$/);
  });
});

test.describe('Badge dot', () => {
  test('draws a round dot in the text color before the text', async ({ page }) => {
    const badge = page.getByTestId('badge-dot');
    const dot = await badge.evaluate(el => {
      const cs = getComputedStyle(el, '::before');
      return { width: parseFloat(cs.width), height: parseFloat(cs.height), bg: cs.backgroundColor, color: getComputedStyle(el).color };
    });
    expect(dot.width).toBeGreaterThan(0);
    expect(dot.width).toBe(dot.height);
    expect(dot.bg).toBe(dot.color);
  });

  test('is a solid dot with no text', async ({ page }) => {
    for (const id of ['badge-dot-only', 'badge-dot-only-filled']) {
      const badge = page.getByTestId(id);
      const rect = await box(badge);
      expect(rect.width).toBe(rect.height);
      expect(rect.width).toBeLessThan(12);
      expect(isVisibleColor(await getBg(badge))).toBe(true);
    }
    const outline = page.getByTestId('badge-dot-only');
    expect(await getBg(outline)).toBe(await getColor(outline));
  });
});

test.describe('Progress indeterminate', () => {
  const fillOf = (id: string) => (page: import('./base').Page) =>
    page.getByTestId(id).locator('.vane-progress-fill');

  test('slides a fill of 40% of the track, the other way in RTL', async ({ page }) => {
    const fill = fillOf('progress-indeterminate')(page);
    expect(await getStyle(fill, 'animation-name')).toBe('vane-progress-slide');
    const track = await px(page.getByTestId('progress-indeterminate'), 'width');
    expect(Math.abs(await px(fill, 'width') - track * 0.4)).toBeLessThan(1);
    expect(await getStyle(fillOf('progress-indeterminate-rtl')(page), 'animation-name')).toBe('vane-progress-slide-rtl');
    expect(await getStyle(fillOf('progress-indeterminate-ltr-island')(page), 'animation-name')).toBe('vane-progress-slide');
  });

  test('stands still with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await getStyle(fillOf('progress-indeterminate')(page), 'animation-name')).toBe('none');
  });

  test('follows the nearest dir attribute, also when a build lowers :dir() for older browsers', async ({ page }) => {
    // A build for older browsers (here Safari 16) turns :dir(rtl) into a :lang() list of
    // right-to-left languages, which this page (lang="en", dir="rtl" on a wrapper) never matches.
    const lightningcss = await import('lightningcss');
    const { transform } = (lightningcss.transform ? lightningcss : (lightningcss as unknown as { default: typeof lightningcss }).default);
    const css = await page.evaluate(() => Array.from(document.styleSheets, sheet => Array.from(sheet.cssRules, rule => rule.cssText).join('\n')).join('\n'));
    const lowered = transform({ filename: 'page.css', code: Buffer.from(css), targets: { safari: 16 << 16 } }).code.toString();
    expect(lowered).toContain(':lang(');
    await page.evaluate((text) => {
      for (const sheet of Array.from(document.styleSheets)) sheet.disabled = true;
      const style = document.createElement('style');
      style.textContent = text;
      document.head.append(style);
    }, lowered);

    const expected = {
      'progress-indeterminate': 'vane-progress-slide',
      'progress-indeterminate-rtl': 'vane-progress-slide-rtl',
      'progress-indeterminate-ltr-island': 'vane-progress-slide',
    };
    for (const [id, name] of Object.entries(expected)) {
      expect(await getStyle(fillOf(id)(page), 'animation-name'), id).toBe(name);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [id, name] of Object.entries(expected)) {
      // matrix(a, b, c, d, tx, ty): the bar rests on the side the slide ends on
      const shift = parseFloat((await getStyle(fillOf(id)(page), 'transform')).split(',')[4]);
      expect(Math.sign(shift), id).toBe(name.endsWith('-rtl') ? -1 : 1);
    }
  });
});

test.describe('srOnly, aspect ratio and fixed gaps', () => {
  test('srOnly takes the text out of the layout but keeps it in the page', async ({ page }) => {
    const text = page.getByTestId('text-sr-only');
    expect(await getStyle(text, 'position')).toBe('absolute');
    const rect = await box(text);
    expect(rect.width).toBeLessThanOrEqual(1);
    expect(rect.height).toBeLessThanOrEqual(1);
    await expect(text).toHaveText('Only for screen readers');
  });

  test('srOnly on a Label around its control hides only the label text', async ({ page }) => {
    const input = page.getByTestId('label-sr-only-input');
    const field = await box(input);
    expect(field.width).toBeGreaterThan(100);
    expect(field.height).toBeGreaterThan(20);
    const text = await box(page.getByTestId('label-sr-only-wrap').locator('.vane-label-text'));
    expect(text.width).toBeLessThanOrEqual(1);
    expect(text.height).toBeLessThanOrEqual(1);
    await expect(input).toHaveAccessibleName('Email');
    // a Label that holds only its text still leaves the layout as a whole
    const label = page.getByTestId('label-sr-only-text');
    expect(await getStyle(label, 'position')).toBe('absolute');
    expect((await box(label)).width).toBeLessThanOrEqual(1);
    await expect(page.getByTestId('label-sr-only-for')).toHaveAccessibleName('Name');
  });

  test('aspect props fix the shape', async ({ page }) => {
    const img = await box(page.getByTestId('img-aspect-square'));
    expect(Math.abs(img.width - img.height)).toBeLessThan(0.5);
    const card = await box(page.getByTestId('card-aspect-video'));
    expect(Math.abs(card.height - card.width * 9 / 16)).toBeLessThan(1);
  });

  test('a fixed gap step stays the same at every size, and steps grow', async ({ page }) => {
    const smXs = await px(page.getByTestId('row-sm-gap-xs'), 'column-gap');
    const xlXs = await px(page.getByTestId('row-xl-gap-xs'), 'column-gap');
    const smXl = await px(page.getByTestId('row-sm-gap-xl'), 'column-gap');
    expect(smXs).toBeGreaterThan(0);
    expect(xlXs).toBe(smXs);
    expect(smXl).toBeGreaterThan(smXs);
  });
});
