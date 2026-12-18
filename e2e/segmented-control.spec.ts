import { test, expect, getStyle, getBg, getColor, getSegmentSurface, TRANSPARENT, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['SegmentedControlFixtures'] });

// SegmentedControl (fixtures: SegmentedControlFixtures in e2e/fixtures/test-fixtures.tsx). A
// segment's data-testid lands on its radio, so `segment()` steps up to the <label>. The selected
// surface is the control's sliding indicator where anchor positioning works (Chromium), so the
// tests read it with `selectedBg()`; e2e/anchor-effects.spec.ts covers the indicator itself.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="segmented-control-section"]');
});

const segment = (page: Page, testId: string) => page.getByTestId(testId).locator('xpath=..');

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error('element has no box');
  return rect;
};

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));

/** The background of the selected surface of a segment, whichever element draws it */
const selectedBg = async (locator: Locator) => (await getSegmentSurface(locator)).bg;

/** WCAG contrast of two colors the browser resolved, through a canvas */
const contrast = (page: Page, fg: string, bg: string) => page.evaluate(([a, b]) => {
  const ctx = document.createElement('canvas').getContext('2d')!;
  const lum = (c: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, bl] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}, [fg, bg]);

/** WCAG relative luminance of a color the browser resolved, through a canvas */
const luminance = (page: Page, color: string) => page.evaluate(c => {
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}, color);

const lineOpacity = (locator: Locator) =>
  locator.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return style.content === 'none' ? null : parseFloat(style.opacity);
  });

test.describe('SegmentedControl size', () => {
  test('is as tall as a Button of its size, with the same corners', async ({ page }) => {
    const heights: number[] = [];
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const control = page.getByTestId(`seg-${size}`);
      const button = page.getByTestId(`seg-${size}-button`);
      const height = (await box(control)).height;
      expect(Math.abs(height - (await box(button)).height)).toBeLessThan(0.5);
      expect(Math.abs(await px(control, 'border-top-left-radius') - await px(button, 'border-top-left-radius'))).toBeLessThan(0.1);
      heights.push(height);
    }
    for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeGreaterThan(heights[i - 1]);
  });

  test('sits level with a Button and an Input at the default size', async ({ page }) => {
    const control = await box(page.getByTestId('seg-default'));
    for (const id of ['seg-default-button', 'seg-default-input']) {
      const other = await box(page.getByTestId(id));
      expect(Math.abs(other.height - control.height)).toBeLessThan(0.5);
      expect(Math.abs(other.y - control.y)).toBeLessThan(0.5);
    }
  });

  test('insets the segments by the track padding and gives them smaller corners', async ({ page }) => {
    const control = page.getByTestId('seg-md');
    const first = segment(page, 'seg-md-a');
    const outer = await box(control);
    const inner = await box(first);
    const inset = inner.x - outer.x;
    expect(inset).toBeGreaterThan(1);
    expect(Math.abs(inner.y - outer.y - inset)).toBeLessThan(0.5);
    expect(await px(first, 'border-top-left-radius')).toBeLessThan(await px(control, 'border-top-left-radius'));
  });

  test('gives the selected segment the track corners less the track padding, so the curves run parallel', async ({ page }) => {
    for (const id of ['seg-xs', 'seg-sm', 'seg-md', 'seg-lg', 'seg-xl', 'seg-scale-2']) {
      const control = page.getByTestId(id);
      const selected = segment(page, `${id}-a`);
      const outer = await px(control, 'border-top-left-radius');
      const inset = await px(control, 'padding-top');
      expect(outer, id).toBeGreaterThan(inset);
      expect(await px(selected, 'border-top-left-radius'), id).toBeCloseTo(outer - inset, 1);
      expect(parseFloat((await getSegmentSurface(selected)).radius), id).toBeCloseTo(outer - inset, 1);
    }
  });

  test('keeps the corners of a segment with a shape of its own', async ({ page }) => {
    // a rounded segment in a pill control: corners from its own height, as on any control
    const own = segment(page, 'seg-own-shape-a');
    const surface = await getSegmentSurface(own);
    expect(surface.indicator).toBe(false);
    expect(parseFloat(surface.radius)).toBeCloseTo((await box(own)).height * 0.25, 1);
  });

  test('takes the font size of a Button of its size', async ({ page }) => {
    for (const size of ['xs', 'md', 'xl']) {
      expect(await px(segment(page, `seg-${size}-a`), 'font-size'))
        .toBe(await px(page.getByTestId(`seg-${size}-button`), 'font-size'));
    }
  });

  test('fills a full-width control with its segments', async ({ page }) => {
    const outer = await box(page.getByTestId('seg-full'));
    expect(outer.width).toBeCloseTo((await box(page.getByTestId('seg-full-box'))).width, 0);
    const inset = await px(page.getByTestId('seg-full'), 'padding-left');
    let total = 0;
    for (const id of ['seg-full-a', 'seg-full-b', 'seg-full-c']) total += (await box(segment(page, id))).width;
    expect(Math.abs(total + 2 * inset - outer.width)).toBeLessThan(1);
  });

  test('stays as wide as its segments in a column, which stretches its children', async ({ page }) => {
    const control = await box(page.getByTestId('seg-col-control'));
    expect(control.width).toBeLessThan((await box(page.getByTestId('seg-col'))).width / 2);
    const inset = await px(page.getByTestId('seg-col-control'), 'padding-left');
    let total = 0;
    for (const id of ['seg-col-a', 'seg-col-b']) total += (await box(segment(page, id))).width;
    expect(Math.abs(total + 2 * inset - control.width)).toBeLessThan(1);
  });

  test('sizes an icon by the text of the segment', async ({ page }) => {
    const svg = segment(page, 'seg-icons-list').locator('svg');
    const rect = await box(svg);
    const fontSize = await px(segment(page, 'seg-icons-list'), 'font-size');
    expect(rect.width).toBeCloseTo(fontSize, 0);
    expect(rect.height).toBeCloseTo(fontSize, 0);
  });
});

test.describe('SegmentedControl in a narrow container', () => {
  /** The right edge of an element's content box */
  const contentRight = (locator: Locator) => locator.evaluate(el => {
    const style = getComputedStyle(el);
    return el.getBoundingClientRect().right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
  });

  /** Every segment of a control ends inside the track, and the long label ends in an ellipsis */
  const expectSegmentsInside = async (page: Page, control: string, longSegment: string) => {
    const trackRight = await contentRight(page.getByTestId(control));
    const segments = page.getByTestId(control).locator('label');
    for (let i = 0; i < await segments.count(); i++) {
      const rect = await box(segments.nth(i));
      expect(rect.x + rect.width, `segment ${i}`).toBeLessThanOrEqual(trackRight + 0.5);
    }
    const label = segment(page, longSegment).locator('.vane-text-run');
    expect(await getStyle(label, 'text-overflow')).toBe('ellipsis');
    expect(await label.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  };

  test('stays inside a 288px Card, its labels cut short', async ({ page }) => {
    // the track was as wide as its labels (273px) and ran past the Card's 238px content box
    const card = await contentRight(page.getByTestId('seg-narrow-card'));
    const control = await box(page.getByTestId('seg-narrow'));
    expect(control.x + control.width).toBeLessThanOrEqual(card + 0.5);
    await expectSegmentsInside(page, 'seg-narrow', 'seg-narrow-away');
  });

  test('keeps the segments of a full-width control inside its track', async ({ page }) => {
    // the track filled the Card, but its segments could not shrink and ran out of it
    const card = await contentRight(page.getByTestId('seg-narrow-full-card'));
    const control = await box(page.getByTestId('seg-narrow-full'));
    expect(control.x + control.width).toBeCloseTo(card, 0);
    await expectSegmentsInside(page, 'seg-narrow-full', 'seg-narrow-full-away');
  });

  test('draws the selected surface on the shrunk segment', async ({ page }) => {
    for (const [control, selected] of [['seg-narrow', 'seg-narrow-available'], ['seg-narrow-full', 'seg-narrow-full-away']]) {
      const target = await box(segment(page, selected));
      const surface = await getSegmentSurface(segment(page, selected));
      if (!surface.indicator) continue;
      // the control's ::before, placed on the selected segment by anchor positioning
      const indicator = await page.getByTestId(control).evaluate(el => {
        const style = getComputedStyle(el, '::before');
        const rect = el.getBoundingClientRect();
        return { x: rect.x + el.clientLeft + parseFloat(style.left), width: parseFloat(style.width) };
      });
      expect(Math.abs(indicator.x - target.x), control).toBeLessThan(0.5);
      expect(Math.abs(indicator.width - target.width), control).toBeLessThan(0.5);
    }
  });
});

test.describe('SegmentedControl colors', () => {
  test('raises the selected segment as a surface on a neutral track', async ({ page }) => {
    const track = await getBg(page.getByTestId('seg-default'));
    const selected = segment(page, 'seg-default-all');
    const other = segment(page, 'seg-default-open');
    expect(track).not.toBe(TRANSPARENT);
    expect(await selectedBg(selected)).not.toBe(TRANSPARENT);
    expect(await selectedBg(selected)).not.toBe(track);
    expect((await getSegmentSurface(selected)).shadow).not.toBe('none');
    expect(await getBg(other)).toBe(TRANSPARENT);
    expect(await getStyle(other, 'box-shadow')).toBe('none');
    // raised: lighter than the track it sits on
    expect(await luminance(page, await selectedBg(selected))).toBeGreaterThan(await luminance(page, track));
  });

  test('keeps readable text on every segment', async ({ page }) => {
    const track = await getBg(page.getByTestId('seg-default'));
    const selected = segment(page, 'seg-default-all');
    const other = segment(page, 'seg-default-open');
    expect(await contrast(page, await getColor(selected), await selectedBg(selected))).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(page, await getColor(other), track)).toBeGreaterThanOrEqual(4.5);
    // the selected text is the stronger one
    expect(await getColor(selected)).not.toBe(await getColor(other));
  });

  test('draws a line between two segments that are not selected, and none next to the selected one', async ({ page }) => {
    expect(await lineOpacity(segment(page, 'seg-default-all'))).toBeNull();
    expect(await lineOpacity(segment(page, 'seg-default-open'))).toBe(0);
    expect(await lineOpacity(segment(page, 'seg-default-closed'))).toBe(1);
    expect(await lineOpacity(segment(page, 'seg-default-draft'))).toBe(1);
  });

  test('fills the selected segment with filled, in the appearance color', async ({ page }) => {
    const selected = segment(page, 'seg-filled-b');
    const fill = await selectedBg(selected);
    expect(fill).not.toBe(TRANSPARENT);
    expect(fill).not.toBe(await getBg(page.getByTestId('seg-filled')));
    expect(await contrast(page, await getColor(selected), fill)).toBeGreaterThanOrEqual(4.5);
    // a segment with its own appearance keeps it
    await page.getByTestId('seg-filled-c').click({ force: true });
    expect(await selectedBg(segment(page, 'seg-filled-c'))).not.toBe(fill);
  });

  test('tints the selected segment with ghost, on no track', async ({ page }) => {
    expect(await getBg(page.getByTestId('seg-ghost'))).toBe(TRANSPARENT);
    const selected = segment(page, 'seg-ghost-a');
    const tint = await selectedBg(selected);
    expect(tint).not.toBe(TRANSPARENT);
    expect((await getSegmentSurface(selected)).shadow).toBe('none');
    expect(await getBg(segment(page, 'seg-ghost-b'))).toBe(TRANSPARENT);
    expect(await contrast(page, await getColor(selected), tint)).toBeGreaterThanOrEqual(4.5);
  });

  test('stays readable in a dark subtree', async ({ page }) => {
    const track = await getBg(page.getByTestId('seg-dark'));
    const selected = segment(page, 'seg-dark-a');
    const other = segment(page, 'seg-dark-b');
    expect(await selectedBg(selected)).not.toBe(track);
    expect(await contrast(page, await getColor(selected), await selectedBg(selected))).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(page, await getColor(other), track)).toBeGreaterThanOrEqual(4.5);
  });

  test('raises the selected segment above the track in a dark subtree too', async ({ page }) => {
    for (const [control, item, surface] of [
      ['seg-dark', 'seg-dark-a', 'seg-dark-card'],
      ['seg-dark-panel-control', 'seg-dark-panel-a', 'seg-dark-panel'],
    ]) {
      const track = await getBg(page.getByTestId(control));
      const selected = segment(page, item);
      // lighter than the track, as on a light page
      expect(await luminance(page, await selectedBg(selected))).toBeGreaterThan(await luminance(page, track));
      expect(await contrast(page, await getColor(selected), await selectedBg(selected))).toBeGreaterThanOrEqual(4.5);
      // the track shows on the surface behind it: the Card, or a gray panel
      expect(track).not.toBe(await getBg(page.getByTestId(surface)));
    }
  });

  test('takes the light colors again in a light subtree inside a dark one', async ({ page }) => {
    expect(await getBg(page.getByTestId('seg-light-in-dark'))).toBe(await getBg(page.getByTestId('seg-default')));
    expect(await selectedBg(segment(page, 'seg-light-in-dark-a'))).toBe(await selectedBg(segment(page, 'seg-default-all')));
  });
});

const APPEARANCES = ['primary', 'accent', 'secondary', 'tertiary', 'success', 'danger', 'warning', 'info'];
const VARIANTS = ['outline', 'filled', 'ghost'];

test.describe('SegmentedControl contrast', () => {
  test('keeps 4.5:1 text on every segment, for every appearance and variant in both schemes', async ({ page }) => {
    const ids = ['light', 'dark'].flatMap(scheme => VARIANTS.flatMap(variant =>
      APPEARANCES.map(appearance => `seg-grid-${scheme}-${variant}-${appearance}`)));
    const ratios = await page.evaluate((testIds) => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const rgba = (color: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = Array.from(ctx.getImageData(0, 0, 1, 1).data);
        return [r, g, b, a / 255];
      };
      const over = (top: number[], bottom: number[]) => [0, 1, 2].map(i => top[i] * top[3] + bottom[i] * (1 - top[3]));
      // the color behind an element: its own background over those of its ancestors, on white,
      // with the control's sliding indicator between a segment that is its anchor and the control
      const backdrop = (el: Element) => {
        const layers: number[][] = [];
        for (let node: Element | null = el; node; node = node.parentElement) {
          layers.push(rgba(getComputedStyle(node).backgroundColor));
          if (getComputedStyle(node).getPropertyValue('anchor-name').trim() === '--vane-segment') {
            layers.push(rgba(getComputedStyle(node.parentElement!, '::before').backgroundColor));
          }
        }
        return layers.reverse().reduce((acc, layer) => over(layer, acc), [255, 255, 255]);
      };
      const lum = (c: number[]) => {
        const [r, g, b] = c.map(v => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (el: Element) => {
        const bg = backdrop(el);
        const [l1, l2] = [lum(over(rgba(getComputedStyle(el).color), bg)), lum(bg)].sort((x, y) => y - x);
        return (l1 + 0.05) / (l2 + 0.05);
      };
      return testIds.map(id => {
        const [other, selected] = Array.from(document.querySelectorAll(`[data-testid="${id}"] .vane-segmented-control-item`));
        return { id, selected: ratio(selected), other: ratio(other) };
      });
    }, ids);
    expect(ratios).toHaveLength(48);
    const low = ratios.flatMap(r => [
      ...(r.selected < 4.5 ? [`${r.id} selected ${r.selected.toFixed(2)}`] : []),
      ...(r.other < 4.5 ? [`${r.id} other ${r.other.toFixed(2)}`] : []),
    ]);
    expect(low).toEqual([]);
  });
});

test.describe('SegmentedControl in a Field', () => {
  test('takes the size of the Field', async ({ page }) => {
    const control = page.getByTestId('seg-field-plain-control');
    await expect(control).toHaveAttribute('data-size', 'lg');
    expect(Math.abs((await box(control)).height - (await box(page.getByTestId('seg-field-button'))).height)).toBeLessThan(0.5);
  });

  test('is named by the label, with no for that points at nothing', async ({ page }) => {
    const label = page.getByTestId('seg-field').locator(':scope > label');
    expect(await label.getAttribute('for')).toBeNull();
    await expect(page.getByTestId('seg-field-control')).toHaveAccessibleName('View');
  });

  test('rings the track and marks it invalid with the Field error', async ({ page }) => {
    const control = page.getByTestId('seg-field-control');
    await expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(await getStyle(control, 'box-shadow')).not.toBe('none');
    expect(await getStyle(page.getByTestId('seg-field-plain-control'), 'box-shadow')).toBe('none');
  });

  test('keeps its selection in a read-only Field, by pointer and by keyboard', async ({ page }) => {
    const control = page.getByTestId('seg-field-control');
    await expect(control).toHaveAttribute('aria-readonly', 'true');
    // read-only is not faded: its labels stay as readable as an editable control's
    expect(await px(control, 'opacity')).toBe(1);
    expect(await getStyle(segment(page, 'seg-field-grid'), 'cursor')).toBe('default');
    await segment(page, 'seg-field-grid').click();
    await expect(page.getByTestId('seg-field-list')).toBeChecked();
    await page.getByTestId('seg-field-list').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('seg-field-list')).toBeChecked();
    await expect(page.getByTestId('seg-field-grid')).not.toBeChecked();
  });
});

test.describe('SegmentedControl behavior', () => {
  test('selects a segment on a click anywhere on it', async ({ page }) => {
    const open = segment(page, 'seg-default-open');
    const all = segment(page, 'seg-default-all');
    const raised = await selectedBg(all);
    await open.scrollIntoViewIfNeeded();
    const rect = await box(open);
    await page.mouse.click(rect.x + 3, rect.y + rect.height / 2);
    await expect(page.getByTestId('seg-default-open')).toBeChecked();
    await expect(page.getByTestId('seg-default-all')).not.toBeChecked();
    // the surface moves with a 200ms transition, so wait for it to settle
    await expect.poll(() => selectedBg(open)).toBe(raised);
    await expect.poll(() => getBg(all)).toBe(TRANSPARENT);
  });

  test('moves the selection with the arrow keys and rings the focused segment', async ({ page }) => {
    await page.getByTestId('seg-default-all').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('seg-default-open')).toBeChecked();
    await expect(page.getByTestId('seg-default-open')).toBeFocused();
    const focused = segment(page, 'seg-default-open');
    expect(await getStyle(focused, 'outline-style')).toBe('solid');
    expect(await px(focused, 'outline-width')).toBe(2);
    expect(await getStyle(segment(page, 'seg-default-all'), 'outline-style')).toBe('none');
  });

  test('reports the value to a controlled control and skips a disabled segment', async ({ page }) => {
    await expect(page.getByTestId('seg-controlled-week')).toBeChecked();
    await segment(page, 'seg-controlled-day').click();
    await expect(page.getByTestId('seg-controlled-value')).toHaveText('day');
    await expect(page.getByTestId('seg-controlled-day')).toBeChecked();
    const month = segment(page, 'seg-controlled-month');
    expect(await px(month, 'opacity')).toBeLessThan(1);
    expect(await getStyle(month, 'cursor')).toBe('not-allowed');
    await month.click({ force: true });
    await expect(page.getByTestId('seg-controlled-value')).toHaveText('day');
  });

  test('dims a disabled control and keeps its selection', async ({ page }) => {
    const off = segment(page, 'seg-disabled-b');
    expect(await px(off, 'opacity')).toBeLessThan(1);
    await off.click({ force: true });
    await expect(page.getByTestId('seg-disabled-b')).not.toBeChecked();
  });
});

test.describe('SegmentedControl skeleton', () => {
  test('turns into one solid shape of its own size', async ({ page }) => {
    const control = page.getByTestId('seg-skeleton');
    expect(await getBg(control)).not.toBe(await getBg(page.getByTestId('seg-sm')));
    expect(await getStyle(segment(page, 'seg-skeleton-a'), 'visibility')).toBe('hidden');
    expect(Math.abs((await box(control)).height - (await box(page.getByTestId('seg-sm'))).height)).toBeLessThan(0.5);
  });
});
