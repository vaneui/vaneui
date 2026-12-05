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
    expect(await getStyle(mark, 'background-color'))
      .toBe(await getStyle(byId(page, 'scroll-mark-plain'), 'background-color'));
    expect(await getStyle(mark, 'animation-name')).toBe('none');
  });
});
