import { test, expect, type Locator } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['OverlayFocusFixtures'] });

// Focus, Tab order and input modality of the overlays in a real browser, where inert, the
// :focus-visible heuristic and touch input behave as they do for users (jsdom has none of them).

const T = (id: string) => `[data-testid="${id}"]`;

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector(T('overlay-focus-section'));
});

/** Waits for the dialog's own first focus (it runs a frame after the dialog opens). */
async function waitForFocusIn(dialog: Locator) {
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
}

test.describe('Modal Tab order', () => {
  // The last real tab stop of each dialog: a placeholder, a disabled fieldset or the field in a
  // closed details element is not one; an editing host, a control in a shadow root and a video are.
  const lastStops = {
    skeleton: 'of-tab-field',
    fieldset: 'of-tab-field',
    details: 'of-tab-summary',
    editor: 'of-tab-editor',
    shadow: 'of-tab-shadow',
    video: 'of-tab-video',
  } as const;

  for (const [tail, lastStop] of Object.entries(lastStops)) {
    test(`wraps between Close and the last real stop (${tail})`, async ({ page }) => {
      await page.locator(T(`of-tab-open-${tail}`)).click();
      const dialog = page.locator(T('of-tab-modal'));
      await waitForFocusIn(dialog);
      const close = dialog.getByRole('button', { name: 'Close' });
      const last = page.locator(T(lastStop));

      await close.focus();
      await page.keyboard.press('Shift+Tab');
      await expect(last).toBeFocused();
      if (tail === 'shadow') {
        expect(await last.evaluate((el) => el.shadowRoot?.activeElement?.id)).toBe('of-shadow-button');
      }

      await page.keyboard.press('Tab');
      await expect(close).toBeFocused();
    });
  }

  test('takes focus back to Close when Tab leaves an iframe at the end of the dialog', async ({ page }) => {
    await page.locator(T('of-tab-open-iframe')).click();
    const dialog = page.locator(T('of-tab-modal'));
    await waitForFocusIn(dialog);
    const close = dialog.getByRole('button', { name: 'Close' });
    // Tab pressed inside the iframe never reaches the page: the guard after the dialog takes it
    await page.frameLocator(T('of-tab-iframe')).getByRole('button', { name: 'Inside' }).focus();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
  });
});

test.describe('Modal first focus and focus return', () => {
  test('keeps the field with autoFocus and returns focus to the opener', async ({ page }) => {
    const opener = page.locator(T('of-af-open'));
    await opener.click();
    const name = page.locator(T('of-af-name'));
    await expect(name).toBeFocused();
    // the dialog's own first focus runs a frame later and must leave it there
    await page.waitForTimeout(100);
    await expect(name).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.locator(T('of-af-modal'))).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
});

test.describe('Modal skeleton', () => {
  test('keeps the dialog focusable and closable while it loads', async ({ page }) => {
    await page.locator(T('of-skel-open')).click();
    const dialog = page.locator(T('of-skel-modal'));
    await waitForFocusIn(dialog);
    const close = dialog.getByRole('button', { name: 'Close' });
    await expect(close).toBeFocused();

    await close.click();
    await expect(dialog).toHaveCount(0);
  });

  test('moves focus to the initial focus target once the content loads', async ({ page }) => {
    await page.locator(T('of-skel-open')).click();
    const dialog = page.locator(T('of-skel-modal'));
    await waitForFocusIn(dialog);

    await page.evaluate(() => (window as unknown as { __ofSkeletonLoaded: () => void }).__ofSkeletonLoaded());
    await expect(page.locator(T('of-skel-name'))).toBeFocused();
  });
});

test.describe('Modal opened from inside a popup', () => {
  test('keeps the popup and the dialog open while the dialog is used', async ({ page }) => {
    await page.locator(T('of-pm-trigger')).click();
    await page.locator(T('of-pm-edit')).click();
    const dialog = page.locator(T('of-pm-modal'));
    await waitForFocusIn(dialog);

    const note = page.locator(T('of-pm-note'));
    await note.click();
    await page.keyboard.type('milk');

    await expect(dialog).toBeVisible();
    await expect(note).toHaveValue('milk');
    await expect(page.locator(T('of-pm-edit'))).toBeVisible();
  });
});

test.describe('Menu focus', () => {
  test('leaves focus on the field a MenuItem showed', async ({ page }) => {
    await page.locator(T('of-mr-trigger')).click();
    await page.locator(T('of-mr-rename')).click();

    const input = page.locator(T('of-mr-input'));
    await expect(input).toBeFocused();
    await page.waitForTimeout(400);
    await expect(input).toBeFocused();
  });

  test('passes over skeleton items with the first focus and the arrow keys', async ({ page }) => {
    await page.locator(T('of-sm-trigger')).click();
    const edit = page.locator(T('of-sm-edit'));
    const del = page.locator(T('of-sm-delete'));
    await expect(edit).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(del).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(edit).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(del).toBeFocused();
  });
});

test.describe('Tooltip and keyboard focus', () => {
  test('describes the trigger before the hover delay when keyboard focus lands on it', async ({ page }) => {
    await page.locator(T('of-tip-before')).focus();
    await page.keyboard.press('Tab');
    const trigger = page.locator(T('of-tip-trigger'));
    await expect(trigger).toBeFocused();

    // the hover delay is 300ms: the description must be there well before it
    const tooltip = page.getByRole('tooltip').filter({ hasText: 'Save the draft' });
    await expect(tooltip).toBeVisible({ timeout: 150 });
    const id = await tooltip.getAttribute('id');
    await expect(trigger).toHaveAttribute('aria-describedby', id!);
  });
});

test.describe('Tooltip and touch', () => {
  test.use({ hasTouch: true });

  test('does not open on a tap', async ({ page }) => {
    await page.locator(T('of-tip-trigger')).tap();
    await page.waitForTimeout(800);
    await expect(page.getByRole('tooltip').filter({ hasText: 'Save the draft' })).toHaveCount(0);
  });
});
