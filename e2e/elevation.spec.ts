import { test, expect, getStyle, type Page } from './base';
import { SYSTEM_REGIONS } from './fixtures/system-fixtures';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['ElevationFixtures'] });

// Elevation reads as height (fixtures/system-fixtures.tsx, ElevationFixtures). A Popup, a Menu
// dropdown, a Tooltip and the open list of a Select float above the page and its Cards, and a Modal
// above everything: so the three shadow tokens rise from --shadow-raised to --shadow-overlay to
// --shadow-dialog, in offset and in blur, and each floating surface paints its token at every size
// by default. A <Card shadow> keeps its shadow by size, the md one being --shadow-raised. Checked in
// a light and a dark data-theme region, and in print, where a dark region prints as a light one.

type Region = typeof SYSTEM_REGIONS[number];

interface Layer { offsetX: number; offsetY: number; blur: number; spread: number; color: string }

/** The layers of a computed box-shadow that paint something. */
function layers(shadow: string): Layer[] {
  if (!shadow || shadow === 'none') return [];
  return shadow.split(/,(?![^(]*\))/).map(l => l.trim()).flatMap(l => {
    const color = l.match(/^(rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\))/)?.[1] ?? '';
    const nums = l.slice(color.length).trim().split(/\s+/).filter(n => /px$/.test(n)).map(parseFloat);
    const [offsetX = 0, offsetY = 0, blur = 0, spread = 0] = nums;
    const transparent = /^rgba\(0, 0, 0, 0\)$/.test(color) || /\/ 0\)$/.test(color);
    return transparent || /inset/.test(l) ? [] : [{ offsetX, offsetY, blur, spread, color }];
  });
}
const depth = (shadow: string) => {
  const ls = layers(shadow);
  return { offsetY: Math.max(0, ...ls.map(l => l.offsetY)), blur: Math.max(0, ...ls.map(l => l.blur)) };
};

async function openPage(page: Page, testPage: string) {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="elev-light-page"]');
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
}

/** A shadow token as the region resolves it (a probe with `box-shadow: var(token)`). */
async function token(page: Page, region: Region, name: string) {
  return page.locator(`[data-testid="elev-${region}-page"]`).evaluate((host, name) => {
    const probe = document.createElement('div');
    probe.style.boxShadow = `var(${name})`;
    host.appendChild(probe);
    const value = getComputedStyle(probe).boxShadow;
    probe.remove();
    return value;
  }, name);
}

const shadowOf = async (page: Page, testId: string) => {
  const el = page.locator(`[data-testid="${testId}"]`);
  await expect(el).toBeVisible();
  await el.evaluate(node => node.getAnimations({ subtree: true }).forEach(a => a.finish()));
  return getStyle(el, 'box-shadow');
};

async function openMenu(page: Page, region: Region, size: string) {
  await page.locator(`[data-testid="elev-${region}-menu-${size}-trigger"]`).click();
  return shadowOf(page, `elev-${region}-menu-${size}`);
}

async function openModal(page: Page, region: Region, size: string) {
  await page.locator(`[data-testid="elev-${region}-modal-${size}-trigger"]`).click();
  const shadow = await shadowOf(page, `elev-${region}-modal-${size}`);
  await page.keyboard.press('Escape');
  await expect(page.locator(`[data-testid="elev-${region}-modal-${size}"]`)).toHaveCount(0);
  return shadow;
}

for (const region of SYSTEM_REGIONS) {
  test.describe(`elevation in the ${region} scheme`, () => {
    test.beforeEach(async ({ page, testPage }) => openPage(page, testPage));

    test('--shadow-raised, --shadow-overlay and --shadow-dialog rise in offset and in blur', async ({ page }) => {
      const [raised, overlay, dialog] = await Promise.all(['--shadow-raised', '--shadow-overlay', '--shadow-dialog'].map(n => token(page, region, n)));
      const [r, o, d] = [raised, overlay, dialog].map(depth);
      expect(layers(raised).length).toBeGreaterThan(0);
      expect({ overlay: { offsetY: o.offsetY > r.offsetY, blur: o.blur > r.blur }, dialog: { offsetY: d.offsetY > o.offsetY, blur: d.blur > o.blur } })
        .toEqual({ overlay: { offsetY: true, blur: true }, dialog: { offsetY: true, blur: true } });
    });

    test('a <Card shadow> keeps a shadow that grows with its size, and the md one is --shadow-raised', async ({ page }) => {
      const cards = await Promise.all(['xs', 'sm', 'md', 'lg', 'xl'].map(s => shadowOf(page, `elev-${region}-card-${s}`)));
      const ds = cards.map(depth);
      for (let i = 1; i < ds.length; i++) {
        expect({ i, offsetY: ds[i].offsetY >= ds[i - 1].offsetY, blur: ds[i].blur > ds[i - 1].blur }).toEqual({ i, offsetY: true, blur: true });
      }
      expect(layers(cards[2])).toEqual(layers(await token(page, region, '--shadow-raised')));
    });

    test('a Popup paints --shadow-overlay at every size, above a <Card shadow>', async ({ page }) => {
      const overlay = layers(await token(page, region, '--shadow-overlay'));
      const card = depth(await shadowOf(page, `elev-${region}-card-md`));
      for (const s of ['xs', 'md', 'xl']) {
        const shadow = await shadowOf(page, `elev-${region}-popup-${s}`);
        expect({ size: s, layers: layers(shadow) }).toEqual({ size: s, layers: overlay });
        expect({ size: s, higher: depth(shadow).blur > card.blur && depth(shadow).offsetY > card.offsetY }).toEqual({ size: s, higher: true });
      }
    });

    test('a Menu dropdown paints --shadow-overlay at every size', async ({ page }) => {
      const overlay = layers(await token(page, region, '--shadow-overlay'));
      for (const s of ['sm', 'md', 'lg']) {
        const shadow = await openMenu(page, region, s);
        expect({ size: s, layers: layers(shadow) }).toEqual({ size: s, layers: overlay });
        await page.keyboard.press('Escape');
        await expect(page.locator(`[data-testid="elev-${region}-menu-${s}"]`)).toHaveCount(0);
      }
    });

    test('a Tooltip paints --shadow-overlay', async ({ page }) => {
      const overlay = layers(await token(page, region, '--shadow-overlay'));
      expect(layers(await shadowOf(page, `elev-${region}-tooltip`))).toEqual(overlay);
    });

    test('the open list of a Select paints --shadow-overlay at every size', async ({ page }) => {
      const supported = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
      test.skip(!supported, 'this engine draws its own list for a Select');
      const overlay = layers(await token(page, region, '--shadow-overlay'));
      for (const s of ['xs', 'md', 'xl']) {
        const shadow = await page.locator(`[data-testid="elev-${region}-select-${s}"]`).evaluate(el => getComputedStyle(el, '::picker(select)').boxShadow);
        expect({ size: s, layers: layers(shadow) }).toEqual({ size: s, layers: overlay });
      }
    });

    test('a Modal paints --shadow-dialog at every size, above a Popup', async ({ page }) => {
      const dialog = layers(await token(page, region, '--shadow-dialog'));
      const popup = depth(await shadowOf(page, `elev-${region}-popup-md`));
      // the open Popups would sit above the Modal's backdrop; close them by reading the Modal alone
      for (const s of ['xs', 'md', 'xl']) {
        const shadow = await openModal(page, region, s);
        expect({ size: s, layers: layers(shadow) }).toEqual({ size: s, layers: dialog });
        expect({ size: s, higher: depth(shadow).blur > popup.blur && depth(shadow).offsetY > popup.offsetY }).toEqual({ size: s, higher: true });
      }
    });
  });
}

test.describe('elevation in print', () => {
  test('a dark region prints the shadows of a light one', async ({ page, testPage }) => {
    await page.emulateMedia({ media: 'print' });
    await openPage(page, testPage);
    for (const name of ['--shadow-raised', '--shadow-overlay', '--shadow-dialog']) {
      expect({ name, dark: layers(await token(page, 'dark', name)) }).toEqual({ name, dark: layers(await token(page, 'light', name)) });
    }
    expect(layers(await shadowOf(page, 'elev-dark-card-md'))).toEqual(layers(await shadowOf(page, 'elev-light-card-md')));
  });
});
