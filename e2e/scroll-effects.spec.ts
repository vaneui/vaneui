import { test, expect, getStyle, type Page, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ScrollEffectsFixtures'] });

/**
 * Scroll-driven effects (scrollHighlight, scrollProgress, scrollShadow, scrollFade): CSS animations
 * on scroll and view timelines, no script. Chromium has scroll timelines, so every effect runs here;
 * the spec scrolls the window or a box and reads the animated values back. A scroll timeline
 * updates in the next frame, so each read polls.
 */

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="scroll-effects-section"]');
});

const byId = (page: Page, id: string) => page.locator(`[data-testid="${id}"]`);

/** Scroll the window so the element's top edge sits `top` px below the top of the viewport */
async function placeTop(page: Page, id: string, top: number) {
  await page.evaluate(([testId, y]) => {
    const el = document.querySelector(`[data-testid="${testId}"]`) as HTMLElement;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (y as number), behavior: 'instant' });
  }, [id, top] as const);
}

/** The width share of a background-size such as "42.5% 100%" */
async function sweepOf(el: Locator): Promise<number> {
  return parseFloat((await getStyle(el, 'background-size')).split(' ')[0]);
}

test.describe('Mark scrollHighlight', () => {
  test('should sweep the highlight in as the mark scrolls into view', async ({ page }) => {
    const mark = byId(page, 'scroll-mark');
    const viewport = page.viewportSize()!.height;

    // below the fold: no highlight yet
    await placeTop(page, 'scroll-mark', viewport + 40);
    await expect.poll(() => sweepOf(mark)).toBe(0);

    // on its way up: part of the way
    await placeTop(page, 'scroll-mark', viewport * 0.7);
    await expect.poll(() => sweepOf(mark)).toBeGreaterThan(0);
    const part = await sweepOf(mark);
    expect(part).toBeLessThan(100);

    // further up the sweep has grown, and above the middle it is full
    await placeTop(page, 'scroll-mark', viewport * 0.55);
    await expect.poll(() => sweepOf(mark)).toBeGreaterThan(part);
    await placeTop(page, 'scroll-mark', viewport * 0.3);
    await expect.poll(() => sweepOf(mark)).toBe(100);

    // drawn as a gradient over a transparent background, from the inline start
    expect(await getStyle(mark, 'background-color')).toBe('rgba(0, 0, 0, 0)');
    expect(await getStyle(mark, 'background-image')).toContain('linear-gradient');
    expect(await getStyle(mark, 'background-position')).toBe('0% 50%');
  });

  test('should sweep in the color of its appearance and variant', async ({ page }) => {
    await placeTop(page, 'scroll-mark-success', 100);
    const plainFill = await getStyle(byId(page, 'scroll-mark-success-plain'), 'background-color');
    const image = await getStyle(byId(page, 'scroll-mark-success'), 'background-image');
    expect(image).toBe(`linear-gradient(${plainFill}, ${plainFill})`);
    // the outline default draws a different color than the success fill
    const outlineFill = await getStyle(byId(page, 'scroll-mark-plain'), 'background-color');
    expect(outlineFill).not.toBe(plainFill);
  });

  test('should sweep from the right in a right-to-left context', async ({ page }) => {
    expect(await getStyle(byId(page, 'scroll-mark-rtl'), 'background-position')).toBe('100% 50%');
  });

  test('should show the whole highlight with reduced motion, as a plain Mark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const viewport = page.viewportSize()!.height;
    await placeTop(page, 'scroll-mark', viewport + 40);
    const mark = byId(page, 'scroll-mark');
    expect(await getStyle(mark, 'background-image')).toBe('none');
    // the Mark's color transition runs from the transparent sweep background to its fill, so poll
    const fill = await getStyle(byId(page, 'scroll-mark-plain'), 'background-color');
    await expect.poll(() => getStyle(mark, 'background-color')).toBe(fill);
    expect(await getStyle(mark, 'animation-name')).toBe('none');
  });
});

/** How much of the track the fill covers, 0 to 1, measured from the inline start */
async function fillShare(track: Locator): Promise<number> {
  return track.evaluate((el) => {
    const t = el.getBoundingClientRect();
    const f = (el.querySelector('.vane-progress-fill') as HTMLElement).getBoundingClientRect();
    const covered = getComputedStyle(el).direction === 'rtl' ? t.right - f.left : f.right - t.left;
    return Math.round(Math.min(Math.max(covered / t.width, 0), 1) * 100) / 100;
  });
}

async function scrollToShare(page: Page, share: number) {
  await page.evaluate((s) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: max * s, behavior: 'instant' });
  }, share);
}

test.describe('Progress scrollProgress', () => {
  test('should fill with the page scroll: empty at the top, full at the bottom', async ({ page }) => {
    const bar = byId(page, 'scroll-progress');
    await scrollToShare(page, 0);
    await expect.poll(() => fillShare(bar)).toBe(0);
    await scrollToShare(page, 0.5);
    await expect.poll(() => fillShare(bar)).toBeCloseTo(0.5, 1);
    await scrollToShare(page, 1);
    await expect.poll(() => fillShare(bar)).toBe(1);
    // the bar follows the scroll at once: no transition on the fill
    expect(await getStyle(bar.locator('.vane-progress-fill'), 'transition-property')).toBe('none');
  });

  test('should fill from the right in a right-to-left context', async ({ page }) => {
    const bar = byId(page, 'scroll-progress-rtl');
    await scrollToShare(page, 0.25);
    await expect.poll(() => fillShare(bar)).toBeCloseTo(0.25, 1);
    const track = await bar.boundingBox();
    const fill = await bar.locator('.vane-progress-fill').boundingBox();
    // the fill slid in from the right: its start edge sits three quarters across the track
    expect((fill!.x - track!.x) / track!.width).toBeCloseTo(0.75, 1);
  });

  test('should be decorative and keep following the scroll with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const bar = byId(page, 'scroll-progress');
    expect(await bar.getAttribute('aria-hidden')).toBe('true');
    expect(await bar.getAttribute('aria-valuenow')).toBeNull();
    expect(await bar.getAttribute('role')).toBeNull();
    await scrollToShare(page, 1);
    await expect.poll(() => fillShare(bar)).toBe(1);
  });

  test('should ship the rule that hides the bar without scroll timelines', async ({ page }) => {
    // Chromium has scroll timelines, so the fallback cannot run here; check that the compiled
    // stylesheet still carries it after the build minified it
    const hidden = await page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSSupportsRule && /^not\s*\(animation-timeline:\s*scroll\(\)\)$/.test(rule.conditionText)) {
            for (const inner of Array.from(rule.cssRules)) {
              if (inner instanceof CSSStyleRule && inner.selectorText === '.vane-progress-scroll') found.push(inner.style.display);
            }
          }
          if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
      return found;
    });
    expect(hidden).toEqual(['none']);
  });
});

const MD_SHADOW = 'rgba(0, 0, 0, 0.1) 0px 6px 12px -3px, rgba(0, 0, 0, 0.06) 0px 2px 4px -1px';

/** Scroll the window to `y` px from the top */
async function scrollToY(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
}

/** The shadows of a computed box-shadow that paint something: transparent ones dropped */
function visibleShadows(boxShadow: string): string[] {
  if (boxShadow === 'none') return [];
  return boxShadow.split(/,(?![^(]*\))/).map(p => p.trim()).filter(p => !/^rgba\([^)]*,\s*0\)/.test(p));
}

/** The largest alpha among the shadows of a computed box-shadow (0 for none) */
function maxAlpha(boxShadow: string): number {
  const alphas = [...boxShadow.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map(m => parseFloat(m[1]));
  const opaque = /rgb\(/.test(boxShadow) ? [1] : [];
  return Math.max(0, ...alphas, ...opaque);
}

test.describe('scrollShadow', () => {
  test('should show no shadow at the top and fade one in over the first 32px of scroll', async ({ page }) => {
    const row = byId(page, 'scroll-shadow-row');
    await scrollToY(page, 0);
    await expect.poll(async () => maxAlpha(await getStyle(row, 'box-shadow'))).toBe(0);
    // a plain Row draws no shadow at all; the sticky one matches it at the top
    expect(await getStyle(byId(page, 'scroll-shadow-row-plain'), 'box-shadow')).toBe('none');

    await scrollToY(page, 16);
    await expect.poll(async () => maxAlpha(await getStyle(row, 'box-shadow'))).toBeGreaterThan(0);
    expect(maxAlpha(await getStyle(row, 'box-shadow'))).toBeLessThan(0.1);

    await scrollToY(page, 100);
    await expect.poll(() => getStyle(row, 'box-shadow')).toContain(MD_SHADOW);
  });

  test('should keep a component shadow at the top and add the scroll shadow after it', async ({ page }) => {
    const card = byId(page, 'scroll-shadow-card');
    const own = visibleShadows(await getStyle(byId(page, 'scroll-shadow-card-plain'), 'box-shadow'));
    expect(own.length).toBeGreaterThan(0);
    // at the top the Card draws its own shadow (the animation pads the list with transparent ones)
    await scrollToY(page, 0);
    await expect.poll(async () => visibleShadows(await getStyle(card, 'box-shadow'))).toEqual(own);
    await scrollToY(page, 200);
    await expect.poll(async () => visibleShadows(await getStyle(card, 'box-shadow')))
      .toEqual([...own, ...visibleShadows(MD_SHADOW)]);
  });

  test('should take the shadow from --scroll-shadow', async ({ page }) => {
    const row = byId(page, 'scroll-shadow-row');
    await row.evaluate((el) => el.style.setProperty('--scroll-shadow', '0 1px 0 0 rgb(255 0 0)'));
    await scrollToY(page, 100);
    await expect.poll(() => getStyle(row, 'box-shadow')).toContain('rgb(255, 0, 0) 0px 1px 0px 0px');
  });
});

/** The start and end fade of a scroll box, each 0 to 1, to one decimal (a scroll range of a
 *  fractional length stops a pixel short of its end) */
async function fades(el: Locator): Promise<[number, number]> {
  return el.evaluate((node) => {
    const cs = getComputedStyle(node);
    return [
      Math.round(parseFloat(cs.getPropertyValue('--vane-fade-start')) * 10) / 10,
      Math.round(parseFloat(cs.getPropertyValue('--vane-fade-end')) * 10) / 10,
    ] as [number, number];
  });
}

/** Scroll a box to a share (0 to 1) of its block or inline scroll range */
async function scrollBox(el: Locator, share: number, axis: 'block' | 'inline' = 'block') {
  await el.evaluate((node, [s, a]) => {
    if (a === 'block') node.scrollTop = (node.scrollHeight - node.clientHeight) * (s as number);
    else {
      const max = node.scrollWidth - node.clientWidth;
      // a right-to-left box scrolls toward negative scrollLeft
      node.scrollLeft = (getComputedStyle(node).direction === 'rtl' ? -max : max) * (s as number);
    }
  }, [share, axis] as const);
}

test.describe('scrollFade', () => {
  test('should fade the end of a column at the top, both edges mid-way, the start at the bottom', async ({ page }) => {
    const col = byId(page, 'scroll-fade-col');
    await col.scrollIntoViewIfNeeded();
    await scrollBox(col, 0);
    await expect.poll(() => fades(col)).toEqual([0, 1]);
    await scrollBox(col, 0.5);
    await expect.poll(() => fades(col)).toEqual([1, 1]);
    await scrollBox(col, 1);
    await expect.poll(() => fades(col)).toEqual([1, 0]);
    // part of the way into the first 1.5rem (24px) the start fade is part of the way in
    await col.evaluate((node) => { node.scrollTop = 12; });
    await expect.poll(async () => (await fades(col))[0]).toBeCloseTo(0.5, 1);
    expect(await getStyle(col, 'mask-image')).toContain('linear-gradient');
  });

  test('should not fade a box that does not overflow', async ({ page }) => {
    const short = byId(page, 'scroll-fade-short');
    await short.scrollIntoViewIfNeeded();
    await expect.poll(() => fades(short)).toEqual([0, 0]);
  });

  test('should take the fade length from --scroll-fade-size', async ({ page }) => {
    const col = byId(page, 'scroll-fade-col');
    await col.evaluate((node) => { node.style.setProperty('--scroll-fade-size', '48px'); node.scrollTop = 24; });
    await expect.poll(async () => (await fades(col))[0]).toBeCloseTo(0.5, 1);
  });

  test('should keep the border, shadow and outline of a Card: the mask paints past the box', async ({ page }) => {
    const card = byId(page, 'scroll-fade-card');
    await card.scrollIntoViewIfNeeded();
    await scrollBox(card, 0.5);
    await expect.poll(() => fades(card)).toEqual([1, 1]);
    expect(await getStyle(card, 'mask-clip')).toBe('padding-box, padding-box, no-clip');
    expect(await getStyle(card, 'mask-composite')).toBe('add, exclude, add');
    expect(await getStyle(card, 'box-shadow')).not.toBe('none');
  });

  test('should fade a Row along the inline axis, from the inline start in RTL too', async ({ page }) => {
    for (const id of ['scroll-fade-row', 'scroll-fade-row-rtl']) {
      const row = byId(page, id);
      await row.scrollIntoViewIfNeeded();
      await scrollBox(row, 0, 'inline');
      await expect.poll(() => fades(row)).toEqual([0, 1]);
      await scrollBox(row, 1, 'inline');
      await expect.poll(() => fades(row)).toEqual([1, 0]);
    }
    expect(await getStyle(byId(page, 'scroll-fade-row'), 'mask-image')).toContain('to right');
    expect(await getStyle(byId(page, 'scroll-fade-row-rtl'), 'mask-image')).toContain('to left');
  });

  test('should fade a long Menu dropdown by default, on its inner scroll box', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 500 });
    const trigger = byId(page, 'scroll-fade-menu-trigger');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const popup = page.locator('.vane-popup[data-menu-dropdown]:has-text("Line 40")');
    await expect(popup).toBeVisible();
    await expect(popup).toHaveClass(/vane-scroll-fade/);
    const box = popup.locator(':scope > .vane-popup-scroll');
    // the dropdown is capped by the room beside its trigger, so its items scroll
    await expect.poll(() => box.evaluate((n) => n.scrollHeight > n.clientHeight)).toBe(true);
    expect(await getStyle(popup, 'mask-image')).toBe('none');
    expect(await getStyle(box, 'mask-image')).toContain('linear-gradient');
    await scrollBox(box, 0);
    await expect.poll(() => fades(box)).toEqual([0, 1]);
    await scrollBox(box, 1);
    await expect.poll(() => fades(box)).toEqual([1, 0]);
  });
});
