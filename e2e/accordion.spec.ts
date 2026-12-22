import { test, expect, getStyle, getBg, getFontSize, isVisibleColor, TRANSPARENT, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['AccordionFixtures'] });

// Accordion (fixtures: AccordionFixtures in e2e/fixtures/test-fixtures.tsx). Every item is a
// native <details>; the browser owns the open state, the keyboard and the single-open grouping.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="accordion-section"]');
});

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));

const summary = (page: Page, testId: string) => page.getByTestId(testId).locator('summary');
const content = (page: Page, testId: string) => page.getByTestId(testId).locator('.vane-accordion-content');
const isOpen = (page: Page, testId: string) => page.getByTestId(testId).evaluate(el => (el as HTMLDetailsElement).open);

test.describe('Accordion opening', () => {
  test('clicking a summary opens its item and shows the content', async ({ page }) => {
    expect(await isOpen(page, 'acc-default-1')).toBe(false);
    await expect(content(page, 'acc-default-1')).toBeHidden();
    await summary(page, 'acc-default-1').click();
    expect(await isOpen(page, 'acc-default-1')).toBe(true);
    await expect(content(page, 'acc-default-1')).toBeVisible();
    await expect(content(page, 'acc-default-1')).toHaveText('First content');
  });

  test('opening one item closes the other (single open by default)', async ({ page }) => {
    await summary(page, 'acc-default-1').click();
    await summary(page, 'acc-default-2').click();
    expect(await isOpen(page, 'acc-default-2')).toBe(true);
    expect(await isOpen(page, 'acc-default-1')).toBe(false);
    await expect(content(page, 'acc-default-1')).toBeHidden();
  });

  test('clicking an open summary closes it', async ({ page }) => {
    await summary(page, 'acc-default-1').click();
    await summary(page, 'acc-default-1').click();
    expect(await isOpen(page, 'acc-default-1')).toBe(false);
  });

  test('multiple keeps several items open', async ({ page }) => {
    await summary(page, 'acc-multiple-1').click();
    await summary(page, 'acc-multiple-2').click();
    expect(await isOpen(page, 'acc-multiple-1')).toBe(true);
    expect(await isOpen(page, 'acc-multiple-2')).toBe(true);
  });

  test('defaultOpen starts the item open', async ({ page }) => {
    expect(await isOpen(page, 'acc-open-1')).toBe(true);
    await expect(content(page, 'acc-open-1')).toBeVisible();
    expect(await isOpen(page, 'acc-open-2')).toBe(false);
  });

  test('a controlled item reports the change and follows its state', async ({ page }) => {
    await summary(page, 'acc-controlled-1').click();
    await expect(page.getByTestId('acc-controlled-state')).toHaveText('open');
    expect(await isOpen(page, 'acc-controlled-1')).toBe(true);
    await summary(page, 'acc-controlled-1').click();
    await expect(page.getByTestId('acc-controlled-state')).toHaveText('closed');
    expect(await isOpen(page, 'acc-controlled-1')).toBe(false);
  });

  test('the content is revealed by an animation that ends at its natural height', async ({ page }) => {
    await summary(page, 'acc-default-1').click();
    const body = content(page, 'acc-default-1');
    await expect.poll(async () => (await body.boundingBox())?.height ?? 0).toBeGreaterThan(20);
    const settled = (await body.boundingBox())!.height;
    await page.waitForTimeout(400);
    expect((await body.boundingBox())!.height).toBe(settled);
  });
});

test.describe('Accordion animation', () => {
  test('the content grows through intermediate heights while opening (Chromium 131+)', async ({ page }) => {
    const heights = await page.getByTestId('acc-default-1').evaluate(async el => {
      // the wrapper keeps its height while the details content box around it grows
      const samples: number[] = [];
      (el.querySelector('summary') as HTMLElement).click();
      const start = performance.now();
      while (performance.now() - start < 500) {
        samples.push(el.getBoundingClientRect().height);
        await new Promise(requestAnimationFrame);
      }
      return samples;
    });
    const final = heights[heights.length - 1];
    const closed = heights[0];
    expect(final).toBeGreaterThan(closed + 20);
    expect(heights.some(h => h > closed + 1 && h < final - 1)).toBe(true);
  });

  test('with reduced motion the item opens at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const heights = await page.getByTestId('acc-default-2').evaluate(async el => {
      const closed = el.getBoundingClientRect().height;
      (el.querySelector('summary') as HTMLElement).click();
      await new Promise(requestAnimationFrame);
      const first = el.getBoundingClientRect().height;
      await new Promise(resolve => setTimeout(resolve, 400));
      return [closed, first, el.getBoundingClientRect().height];
    });
    expect(heights[1]).toBeGreaterThan(heights[0] + 20);
    expect(heights[1]).toBe(heights[2]);
  });
});

test.describe('Accordion keyboard', () => {
  test('Enter and Space on a focused summary toggle the item', async ({ page }) => {
    await summary(page, 'acc-default-1').focus();
    await page.keyboard.press('Enter');
    expect(await isOpen(page, 'acc-default-1')).toBe(true);
    await page.keyboard.press('Space');
    expect(await isOpen(page, 'acc-default-1')).toBe(false);
    await page.keyboard.press('Space');
    expect(await isOpen(page, 'acc-default-1')).toBe(true);
  });

  test('Tab moves from one summary to the next and skips a disabled one', async ({ page }) => {
    await summary(page, 'acc-default-1').focus();
    await page.keyboard.press('Tab');
    await expect(summary(page, 'acc-default-2')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(summary(page, 'acc-default-3')).not.toBeFocused();
  });

  test('keyboard focus draws a ring inside the row, where the Accordion does not clip it', async ({ page }) => {
    await summary(page, 'acc-default-1').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const row = summary(page, 'acc-default-1');
    await expect(row).toBeFocused();
    expect(await px(row, 'outline-width')).toBe(2);
    expect(await getStyle(row, 'outline-style')).toBe('solid');
    expect(await px(row, 'outline-offset')).toBeLessThan(0);
    expect(isVisibleColor(await getStyle(row, 'outline-color'))).toBe(true);
  });

  test('a pointer click draws no focus ring', async ({ page }) => {
    await summary(page, 'acc-default-2').click();
    expect(await getStyle(summary(page, 'acc-default-2'), 'outline-style')).toBe('none');
  });
});

test.describe('Accordion disabled', () => {
  test('a disabled item does not open on click and is out of the tab order', async ({ page }) => {
    const row = summary(page, 'acc-default-3');
    await row.click({ force: true });
    expect(await isOpen(page, 'acc-default-3')).toBe(false);
    await expect(row).toHaveAttribute('aria-disabled', 'true');
    await expect(row).toHaveAttribute('tabindex', '-1');
    expect(parseFloat(await getStyle(page.getByTestId('acc-default-3'), 'opacity'))).toBeLessThan(1);
  });
});

test.describe('Accordion look', () => {
  test('the group has a border, corners and the surface color', async ({ page }) => {
    const root = page.getByTestId('acc-default');
    expect(await px(root, 'border-top-width')).toBe(1);
    expect(await px(root, 'border-top-left-radius')).toBeGreaterThan(0);
    expect(isVisibleColor(await getStyle(root, 'border-top-color'))).toBe(true);
    expect(isVisibleColor(await getBg(root))).toBe(true);
    expect(await getStyle(root, 'overflow')).toBe('hidden');
  });

  test('a 1px divider separates items, in the border color, and none sits above the first', async ({ page }) => {
    const root = page.getByTestId('acc-default');
    const first = page.getByTestId('acc-default-1');
    const second = page.getByTestId('acc-default-2');
    expect(await px(first, 'border-top-width')).toBe(0);
    expect(await px(second, 'border-top-width')).toBe(1);
    expect(await getStyle(second, 'border-top-color')).toBe(await getStyle(root, 'border-top-color'));
  });

  test('the native marker is gone and the summary is a flex row with the chevron at the end', async ({ page }) => {
    const row = summary(page, 'acc-default-1');
    expect(await getStyle(row, 'list-style-type')).toBe('none');
    expect(await getStyle(row, 'display')).toBe('flex');
    expect(await getStyle(row, 'cursor')).toBe('pointer');
    const rowBox = (await row.boundingBox())!;
    const chevron = (await row.locator('.vane-accordion-chevron svg').boundingBox())!;
    expect(chevron.x + chevron.width).toBeGreaterThan(rowBox.x + rowBox.width - 40);
    const title = (await row.locator('.vane-accordion-title').boundingBox())!;
    expect(title.x).toBeLessThan(rowBox.x + 40);
  });

  test('the summary takes a hover tint', async ({ page }) => {
    const row = summary(page, 'acc-default-2');
    await page.mouse.move(0, 0);
    const before = await getBg(row);
    await row.hover();
    await expect.poll(() => getBg(row)).not.toBe(before);
    expect(isVisibleColor(await getBg(row))).toBe(true);
  });

  test('the chevron turns upside down while its item is open', async ({ page }) => {
    const chevron = page.getByTestId('acc-default-1').locator('.vane-accordion-chevron');
    expect(await getStyle(chevron, 'transform')).toBe('none');
    await summary(page, 'acc-default-1').click();
    await expect.poll(() => getStyle(chevron, 'transform')).toMatch(/^matrix\(-1, [-0-9.e]+, [-0-9.e]+, -1, 0, 0\)$/);
    await summary(page, 'acc-default-1').click();
    await expect.poll(() => getStyle(chevron, 'transform')).toBe('none');
  });

  test('the chevron is hidden from assistive technology and the title takes the free width', async ({ page }) => {
    await expect(page.getByTestId('acc-default-1').locator('.vane-accordion-chevron')).toHaveAttribute('aria-hidden', 'true');
    const title = page.getByTestId('acc-default-1').locator('.vane-accordion-title');
    expect(await getStyle(title, 'flex-grow')).toBe('1');
  });
});

test.describe('Accordion sizes', () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

  test('summary padding grows strictly from xs to xl, vertical and sideways', async ({ page }) => {
    const vertical: number[] = [];
    const sideways: number[] = [];
    for (const size of sizes) {
      const row = summary(page, `acc-${size}-1`);
      vertical.push(await px(row, 'padding-top'));
      sideways.push(await px(row, 'padding-left'));
      expect(await px(row, 'padding-bottom')).toBe(vertical[vertical.length - 1]);
    }
    for (let i = 1; i < sizes.length; i++) {
      expect(vertical[i]).toBeGreaterThan(vertical[i - 1]);
      expect(sideways[i]).toBeGreaterThan(sideways[i - 1]);
    }
    expect(vertical[2]).toBe(16); // md
    expect(sideways[2]).toBe(24); // the inline padding of a md Card
  });

  test('summary text, row gap, content inset and corners grow with the size', async ({ page }) => {
    const fonts: number[] = [];
    const gaps: number[] = [];
    const insets: number[] = [];
    const radii: number[] = [];
    for (const size of sizes) {
      fonts.push(await getFontSize(summary(page, `acc-${size}-1`)));
      gaps.push(await px(summary(page, `acc-${size}-1`), 'column-gap'));
      insets.push(await px(content(page, `acc-${size}-1`), 'padding-left'));
      radii.push(await px(page.getByTestId(`acc-${size}`), 'border-top-left-radius'));
    }
    for (let i = 1; i < sizes.length; i++) {
      expect(fonts[i]).toBeGreaterThan(fonts[i - 1]);
      expect(gaps[i]).toBeGreaterThan(gaps[i - 1]);
      expect(insets[i]).toBeGreaterThan(insets[i - 1]);
      expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    }
    expect(fonts[2]).toBe(16); // md
  });

  test('the content keeps only its bottom inset, so the summary and the text are one inset apart', async ({ page }) => {
    const body = content(page, 'acc-md-1');
    expect(await px(body, 'padding-top')).toBe(0);
    expect(await px(body, 'padding-bottom')).toBe(16);
  });

  test('every item of an Accordion follows its size, an unsized item does not stay md', async ({ page }) => {
    expect(await px(summary(page, 'acc-xl-2'), 'padding-top')).toBe(await px(summary(page, 'acc-xl-1'), 'padding-top'));
  });
});

test.describe('Accordion variants and appearances', () => {
  test('ghost has no outer border or fill but keeps the dividers', async ({ page }) => {
    const root = page.getByTestId('acc-ghost');
    expect(isVisibleColor(await getStyle(root, 'border-top-color'))).toBe(false);
    expect(await getBg(root)).toBe(TRANSPARENT);
    expect(isVisibleColor(await getStyle(page.getByTestId('acc-ghost-2'), 'border-top-color'))).toBe(true);
  });

  test('filled tints the group and draws the dividers in the fill scrim', async ({ page }) => {
    const filled = page.getByTestId('acc-filled');
    const outline = page.getByTestId('acc-default');
    expect(isVisibleColor(await getBg(filled))).toBe(true);
    expect(await getBg(filled)).not.toBe(await getBg(outline));
    expect(isVisibleColor(await getStyle(page.getByTestId('acc-filled-2'), 'border-top-color'))).toBe(true);
    // the title reads on the fill: it is not the outline text color
    expect(await getStyle(summary(page, 'acc-filled-1'), 'color')).not.toBe(await getStyle(summary(page, 'acc-default-1'), 'color'));
  });

  test('an appearance colors the border, the dividers and the text', async ({ page }) => {
    const plain = page.getByTestId('acc-default');
    const danger = page.getByTestId('acc-danger');
    expect(await getStyle(danger, 'border-top-color')).not.toBe(await getStyle(plain, 'border-top-color'));
    expect(await getStyle(page.getByTestId('acc-danger-2'), 'border-top-color')).toBe(await getStyle(danger, 'border-top-color'));
    expect(await getStyle(summary(page, 'acc-danger-1'), 'color')).not.toBe(await getStyle(summary(page, 'acc-default-1'), 'color'));
  });

  test('in the dark scheme the primary Accordion is a raised surface above the page', async ({ page }) => {
    const raised = await getBg(page.getByTestId('acc-dark'));
    const pageBg = await getBg(page.getByTestId('acc-dark-page'));
    expect(isVisibleColor(raised)).toBe(true);
    expect(raised).not.toBe(pageBg);
  });
});

test.describe('Accordion skeleton', () => {
  test('a skeleton Accordion is busy, inert, and draws no chevron', async ({ page }) => {
    const root = page.getByTestId('acc-skeleton');
    await expect(root).toHaveAttribute('aria-busy', 'true');
    await expect(root).toHaveAttribute('inert', '');
    expect(await getStyle(page.getByTestId('acc-skeleton-1').locator('.vane-accordion-chevron'), 'visibility')).toBe('hidden');
  });
});
