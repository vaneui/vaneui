import { test, expect, getStyle, getBg, getColor, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['PortalContextFixtures'] });

// A Modal, Popup, Menu or Tooltip renders at the end of <body>, outside the region of the page it
// was opened from. A region that sets its own direction, language, theme or tokens (a seed color,
// --br-scale) on a wrapper reaches the content in it, so the overlay has to take them along:
// otherwise a menu opened from an Arabic thread lays out left to right, and a dialog opened from a
// violet-seeded panel turns default blue with default corners. The fixture region is right to
// left, Arabic, dark, with a violet accent seed and --br-scale 0, inside a light LTR page.

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="pc-region"]');
});

/** What an overlay root shows of its region: its direction, language, color scheme and corners. */
async function regionOf(locator: Locator) {
  return locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      direction: style.direction,
      arabic: el.matches(':lang(ar)'),
      scheme: style.colorScheme,
      radius: style.borderTopLeftRadius,
    };
  });
}

/** The accent fill of a filled accent Button inside the region, which the overlay's must match. */
async function regionAccent(page: Page): Promise<string> {
  return getBg(page.locator('[data-testid="pc-region-button"]'));
}

const EXPECTED = { direction: 'rtl', arabic: true, scheme: 'dark', radius: '0px' };

test('a Menu opened from the region lays out right to left, dark, square, in the region accent', async ({ page }) => {
  await page.locator('[data-testid="pc-menu-trigger"]').click();
  // the dropdown, not the reference menu placed in the region
  const menu = page.locator('[data-menu-dropdown]');
  await expect(menu).toBeVisible();
  expect(await regionOf(menu)).toEqual(EXPECTED);
  // the accent item has the color of the same item placed in the region (seed and dark theme)
  const item = page.locator('[data-testid="pc-menu-item"]');
  expect(await getColor(item)).toBe(await getColor(page.locator('[data-testid="pc-ref-item"]')));
  expect(await getStyle(item, 'direction')).toBe('rtl');
  // the text starts at the right of the item
  const box = await item.boundingBox();
  const text = await item.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  });
  expect(box!.x + box!.width - (text.x + text.width)).toBeLessThan(text.x - box!.x);
});

test('a Tooltip shown from the region keeps its direction, language and theme', async ({ page }) => {
  await page.locator('[data-testid="pc-tooltip-trigger"]').focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  const region = await regionOf(tooltip);
  expect(region.direction).toBe('rtl');
  expect(region.arabic).toBe(true);
  expect(region.scheme).toBe('dark');
  expect(region.radius).toBe('0px');
});

test('a PopupTrigger popup from the region keeps it, and its accent Button matches the region', async ({ page }) => {
  await page.locator('[data-testid="pc-popup-trigger"]').click();
  const popup = page.locator('[data-testid="pc-popup"]');
  await expect(popup).toBeVisible();
  expect(await regionOf(popup)).toEqual(EXPECTED);
  expect(await getBg(page.locator('[data-testid="pc-popup-button"]'))).toBe(await regionAccent(page));
  expect(await getStyle(page.locator('[data-testid="pc-popup-button"]'), 'border-top-left-radius')).toBe('0px');
});

test('a Modal opened from the region keeps it: header order, accent and corners', async ({ page }) => {
  await page.locator('[data-testid="pc-modal-trigger"]').click();
  const dialog = page.locator('[data-testid="pc-modal"]');
  await expect(dialog).toBeVisible();
  expect(await regionOf(dialog)).toEqual(EXPECTED);
  expect(await getBg(page.locator('[data-testid="pc-modal-button"]'))).toBe(await regionAccent(page));
  // the title starts at the right, the close button sits at the left
  const title = await page.locator('[data-testid="pc-modal-title"]').boundingBox();
  const close = await dialog.getByRole('button', { name: /close/i }).boundingBox();
  expect(close!.x).toBeLessThan(title!.x);
  // the backdrop is part of the dialog's region too
  expect(await getStyle(page.locator('[data-testid="pc-modal-overlay"]'), 'direction')).toBe('rtl');
});

test('a Modal mounted open with no opener takes the region it is rendered in', async ({ page }) => {
  // a click event that moves no focus: nothing in the region is the opener
  await page.locator('[data-testid="pc-mount-modal"]').dispatchEvent('click');
  const dialog = page.locator('[data-testid="pc-mounted-modal"]');
  await expect(dialog).toBeVisible();
  expect(await getStyle(dialog, 'direction')).toBe('rtl');
  expect(await getStyle(dialog, 'border-top-left-radius')).toBe('0px');
  const button = page.locator('[data-testid="pc-mounted-modal-button"]');
  expect(await getStyle(button, '--seed-accent')).toBe('#0d9488');
  // teal, not the default blue: green above red and blue
  const rgb = await getBg(button).then((c) => page.evaluate((color) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
  }, c));
  expect(rgb[1]).toBeGreaterThan(rgb[0]);
  expect(rgb[1]).toBeGreaterThan(rgb[2]);
});

test('a Modal opened with a Popup in one click takes the region from its first style, under the Popup', async ({ page }) => {
  // every transition that starts on the dialog's accent Button: one would mean the dialog was styled
  // with the values of <body> first and took the region's afterwards
  await page.evaluate(() => {
    const runs: string[] = [];
    (window as unknown as { pcPairRuns: string[] }).pcPairRuns = runs;
    document.addEventListener('transitionrun', (event) => {
      const target = event.target as Element;
      if (target.getAttribute('data-testid') === 'pc-pair-modal-button') runs.push(event.propertyName);
    }, true);
  });
  const opener = page.locator('[data-testid="pc-pair-open"]');
  await opener.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await opener.click();
  const dialog = page.locator('[data-testid="pc-pair-modal"]');
  const tip = page.locator('[data-testid="pc-pair-tip"]');
  await expect(dialog).toBeVisible();
  await expect(tip).toBeVisible();

  // the dialog and its backdrop take the region they are rendered in
  expect(await regionOf(dialog)).toEqual(EXPECTED);
  expect(await getStyle(page.locator('[data-testid="pc-pair-overlay"]'), 'direction')).toBe('rtl');
  const modalButton = page.locator('[data-testid="pc-pair-modal-button"]');
  expect(await getBg(modalButton)).toBe(await getBg(page.locator('[data-testid="pc-pair-region-button"]')));
  const runs = await page.evaluate(() => (window as unknown as { pcPairRuns: string[] }).pcPairRuns);
  expect(runs.filter((property) => property === 'background-color' || property === 'color')).toEqual([]);

  // the tip, rendered after the dialog, sits above it and its button takes the click
  const next = page.locator('[data-testid="pc-pair-next"]');
  const box = (await next.boundingBox())!;
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-testid]')?.getAttribute('data-testid') ?? null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  expect.soft(hit).toBe('pc-pair-next');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('[data-testid="pc-pair-steps"]')).toHaveText('1');
  await expect(dialog).toBeVisible();
});

test('content opened in place keeps the region as before (no attributes copied)', async ({ page }) => {
  // the region's own button: the reference every overlay above is compared with
  const button = page.locator('[data-testid="pc-region-button"]');
  expect(await getStyle(button, 'direction')).toBe('rtl');
  expect(await getStyle(button, 'border-top-left-radius')).toBe('0px');
  expect(await getColor(button)).not.toBe('');
});
