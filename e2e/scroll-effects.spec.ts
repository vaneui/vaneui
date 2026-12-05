import { test, expect, getStyle, type Page, type Locator } from './base';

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
