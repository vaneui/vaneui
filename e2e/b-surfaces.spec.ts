import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['BSurfaceFixtures', 'form-controls-section'] });

// One scale for the surfaces (fixtures: BSurfaceFixtures in e2e/fixtures/b-fixtures.tsx):
// - the padding of a Card and a Modal, and of their parts, on one curve at every width;
// - an Alert padded like a Popup;
// - the rows of an Accordion inset like a Card;
// - one corner curve for the surfaces (Card, Modal, Accordion, Popup and the Menu dropdown, the
//   Select's open list), a tighter one for an Alert of any variant, which sits among Cards and in
//   them and must not read as one more (alert-tint.spec.ts), the Tooltip keeping its own;
// - the panel scale of a Card or Modal (14px text on a 20px line, an 18px Title) in a Popup and in
//   an Accordion's content too.
// Each value is the one on the scale, and each relation (an Alert like a Popup, an Accordion row like
// a Card) is read from both elements at every size and width.

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/** The library's responsive steps: desktop from 1280px, tablet 768 to 1023px, mobile under 768px. */
const WIDTHS = { desktop: 1280, tablet: 900, mobile: 375 } as const;
type Width = keyof typeof WIDTHS;

/** The padding of a Card or a Modal (and their parts), and the inline padding of an Accordion row. */
const SURFACE_PADDING: Record<Width, number[]> = {
  desktop: [12, 16, 24, 32, 40],
  tablet: [12, 16, 20, 24, 32],
  mobile: [8, 12, 16, 20, 24],
};

/** The padding of a Popup, which an Alert takes too. */
const POPUP_PADDING: Record<Width, number[]> = {
  desktop: [8, 12, 16, 20, 24],
  tablet: [8, 10, 12, 16, 20],
  mobile: [6, 8, 10, 12, 16],
};

/** The block padding of an Accordion row, at every width. */
const ACCORDION_BLOCK = [8, 12, 16, 20, 24];

/** The corner radius of every surface drawn `rounded`, at `--br-scale: 1`. */
const SURFACE_RADIUS = [8, 10, 12, 14, 16];

/** An Alert's own, in every variant, tighter than a Card's at every size. */
const ALERT_RADIUS = [6, 7, 8, 10, 12];

/** The Tooltip's own rounded radius (a label, not a surface): 1.15.1's, kept. */
const TOOLTIP_RADIUS = [5, 6, 8, 9, 11];

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));
const byId = (page: Page, id: string) => page.getByTestId(id);
const bySize = (read: (size: typeof SIZES[number]) => Promise<number>) => Promise.all(SIZES.map(read));
const round = (n: number) => Math.round(n * 100) / 100;

/** The dropdown a Menu's trigger controls. */
async function dropdownOf(page: Page, size: string): Promise<Locator> {
  const id = await byId(page, `b-menu-trigger-${size}`).getAttribute('aria-controls');
  if (!id) throw new Error(`the Menu ${size} is not open`);
  return page.locator(`[id="${id}"]`);
}

/** The squircle factor this engine draws the default corners at (1 without corner-shape). */
const squircleFactor = (page: Page) => page.evaluate(() => {
  if (!CSS.supports('corner-shape', 'squircle')) return 1;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--squircle-scale')) || 2.4;
});

/** The font size and line height of the element that holds the first text of `locator`. */
const textMetrics = (locator: Locator) => locator.evaluate((root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent?.trim() || !t.parentElement) continue;
    const style = getComputedStyle(t.parentElement);
    return `${parseFloat(style.fontSize)}/${parseFloat(style.lineHeight) || style.lineHeight}`;
  }
  throw new Error('no text');
});

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="b-card-md"]');
});

// ── 1-3. Padding ────────────────────────────────────────────────────────────────────────────────

for (const [width, viewportWidth] of Object.entries(WIDTHS) as [Width, number][]) {
  test.describe(`Surface padding at ${viewportWidth}px (${width})`, () => {
    test.use({ viewport: { width: viewportWidth, height: 900 } });

    test('a Card, a Modal and their parts share one padding curve', async ({ page }) => {
      const want = SURFACE_PADDING[width];
      const read = {
        card: await bySize(s => px(byId(page, `b-card-${s}`), 'padding-top')),
        cardInline: await bySize(s => px(byId(page, `b-card-${s}`), 'padding-left')),
        cardHeader: await bySize(s => px(byId(page, `b-cardhead-${s}`), 'padding-top')),
        cardHeaderInline: await bySize(s => px(byId(page, `b-cardhead-${s}`), 'padding-left')),
        cardBody: await bySize(s => px(byId(page, `b-cardbody-${s}`), 'padding-left')),
        cardFooter: await bySize(s => px(byId(page, `b-cardfoot-${s}`), 'padding-bottom')),
        modalHeader: await bySize(s => px(byId(page, `b-modalhead-${s}`), 'padding-top')),
        modalHeaderInline: await bySize(s => px(byId(page, `b-modalhead-${s}`), 'padding-left')),
        modalBody: await bySize(s => px(byId(page, `b-modalbody-${s}`), 'padding-left')),
        modalBodyBlock: await bySize(s => px(byId(page, `b-modalbody-${s}`), 'padding-top')),
        modalFooter: await bySize(s => px(byId(page, `b-modalfoot-${s}`), 'padding-bottom')),
        modalFooterInline: await bySize(s => px(byId(page, `b-modalfoot-${s}`), 'padding-left')),
      };
      const expected = Object.fromEntries(Object.keys(read).map(k => [k, want]));
      expect(read).toEqual(expected);
    });

    test('an Alert is padded like a Popup of its size', async ({ page }) => {
      const popup = await bySize(s => px(byId(page, `b-popup-${s}`), 'padding-top'));
      const read = {
        popup,
        popupInline: await bySize(s => px(byId(page, `b-popup-${s}`), 'padding-left')),
        alert: await bySize(s => px(byId(page, `b-alert-${s}`), 'padding-top')),
        alertInline: await bySize(s => px(byId(page, `b-alert-${s}`), 'padding-left')),
        alertMessage: await bySize(s => px(byId(page, `b-alert-msg-${s}`), 'padding-top')),
        alertMessageInline: await bySize(s => px(byId(page, `b-alert-msg-${s}`), 'padding-left')),
      };
      const expected = Object.fromEntries(Object.keys(read).map(k => [k, POPUP_PADDING[width]]));
      expect(read).toEqual(expected);
      // and the same value as the Popup next to it, which is what a reader compares
      expect(read.alert).toEqual(popup);
    });

    test('an Accordion row is inset like a Card of its size, and keeps its block padding', async ({ page }) => {
      const summary = (s: string) => byId(page, `b-acc-${s}-1`).locator('summary');
      const content = (s: string) => byId(page, `b-acc-${s}-1`).locator('.vane-accordion-content');
      const card = await bySize(s => px(byId(page, `b-card-${s}`), 'padding-left'));
      const read = {
        summaryStart: await bySize(s => px(summary(s), 'padding-inline-start')),
        summaryEnd: await bySize(s => px(summary(s), 'padding-inline-end')),
        contentStart: await bySize(s => px(content(s), 'padding-inline-start')),
        contentEnd: await bySize(s => px(content(s), 'padding-inline-end')),
        summaryBlock: await bySize(s => px(summary(s), 'padding-top')),
        summaryBlockEnd: await bySize(s => px(summary(s), 'padding-bottom')),
        contentBlockEnd: await bySize(s => px(content(s), 'padding-bottom')),
      };
      const want = SURFACE_PADDING[width];
      expect(read).toEqual({
        summaryStart: want, summaryEnd: want, contentStart: want, contentEnd: want,
        summaryBlock: ACCORDION_BLOCK, summaryBlockEnd: ACCORDION_BLOCK, contentBlockEnd: ACCORDION_BLOCK,
      });
      expect(read.summaryStart).toEqual(card);
    });
  });
}

// ── 4. Corners ──────────────────────────────────────────────────────────────────────────────────

test.describe('One corner curve for every surface', () => {
  test('a rounded Card, Popup and Accordion run 8 to 16px over their sizes, an Alert 6 to 12px', async ({ page }) => {
    const radius = (id: string) => bySize(s => px(byId(page, `${id}-${s}`), 'border-top-left-radius').then(round));
    expect({
      card: await radius('b-r-card'),
      popup: await radius('b-r-popup'),
      alert: await radius('b-r-alert'),
      accordion: await radius('b-r-acc'),
    }).toEqual({ card: SURFACE_RADIUS, popup: SURFACE_RADIUS, alert: ALERT_RADIUS, accordion: SURFACE_RADIUS });
  });

  test('a Popup, a Menu dropdown and a Modal draw the corners of a Card of their size, an Alert tighter ones', async ({ page }) => {
    const radius = (locator: Locator) => px(locator, 'border-top-left-radius').then(round);
    const card = await bySize(s => radius(byId(page, `b-card-${s}`)));
    const factor = await squircleFactor(page);
    expect(card).toEqual(SURFACE_RADIUS.map(r => round(r * factor)));
    expect({
      popup: await bySize(s => radius(byId(page, `b-popup-${s}`))),
      menu: await bySize(async s => radius(await dropdownOf(page, s))),
      modal: await bySize(s => radius(byId(page, `b-modal-${s}`))),
    }).toEqual({ popup: card, menu: card, modal: card });
    // an Alert with a title and one with a plain message alike
    for (const id of ['b-alert', 'b-alert-msg']) {
      const alert = await bySize(s => radius(byId(page, `${id}-${s}`)));
      expect(alert, id).toEqual(ALERT_RADIUS.map(r => round(r * factor)));
      expect(alert.filter((r, i) => r >= card[i]), `${id}: corners as round as a Card's`).toEqual([]);
    }
  });

  test('--br-scale scales the new Popup and Alert corners too', async ({ page }) => {
    await page.getByTestId('b-surface-section').evaluate(el => el.style.setProperty('--br-scale', '0.5'));
    const radius = (id: string) => bySize(s => px(byId(page, `${id}-${s}`), 'border-top-left-radius').then(round));
    expect({ popup: await radius('b-r-popup'), alert: await radius('b-r-alert') })
      .toEqual({ popup: SURFACE_RADIUS.map(r => r / 2), alert: ALERT_RADIUS.map(r => r / 2) });
  });

  test('the items of a Menu dropdown stay concentric with it', async ({ page }) => {
    for (const size of SIZES) {
      const dropdown = await dropdownOf(page, size);
      const outer = await px(dropdown, 'border-top-left-radius');
      const inset = (await px(dropdown, 'padding-top')) + (await px(dropdown, 'border-top-width'));
      const item = await px(byId(page, `b-menu-item-${size}`), 'border-top-left-radius');
      expect([size, round(item)]).toEqual([size, expect.closeTo(Math.max(0, outer - inset), 1)]);
    }
  });

  test('the Select\'s open list draws the corners of a Popup of its size', async ({ page }) => {
    const supported = await page.evaluate(() => CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box'));
    test.skip(!supported, 'this engine draws the native picker');
    const card = await bySize(s => px(byId(page, `b-card-${s}`), 'border-top-left-radius').then(round));
    const list = await bySize(s => byId(page, `select-${s}`).evaluate(el => parseFloat(getComputedStyle(el, '::picker(select)').borderTopLeftRadius)).then(round));
    expect(list).toEqual(card);
  });

  test('a Tooltip keeps its own corners: a label, not a surface', async ({ page }) => {
    const factor = await squircleFactor(page);
    // the default Tooltip is sm; every size is read in b-sizes.spec.ts
    expect(await px(byId(page, 'b-panel-tooltip'), 'border-top-left-radius')).toBeCloseTo(TOOLTIP_RADIUS[1] * factor, 1);
  });
});

// ── 5. Panel text in a Popup and an Accordion's content ─────────────────────────────────────────

test.describe('The panel scale in a Popup and in an Accordion\'s content', () => {
  for (const [width, viewportWidth] of [['desktop', 1280], ['mobile', 375]] as const) {
    test(`an unsized Text, List or Blockquote is 14px on a 20px line, a Title the Card's (${width})`, async ({ page }) => {
      await page.setViewportSize({ width: viewportWidth, height: 900 });
      const metrics = async (id: string) => {
        const style = await byId(page, id).evaluate(el => [parseFloat(getComputedStyle(el).fontSize), parseFloat(getComputedStyle(el).lineHeight)]);
        return `${style[0]}/${style[1]}`;
      };
      const cardTitle = await metrics('b-panel-card-title');
      // the Card's own panel scale, which the other surfaces take: an md Title is 18px on a 24px
      // line, on the 4px grid (it was 18 on 26; b-sizes.spec.ts reads every size in every panel)
      expect([cardTitle, await metrics('b-panel-card-text')]).toEqual(['18/24', '14/20']);
      const read: Record<string, string> = {};
      for (const where of ['popup', 'acc']) {
        for (const part of ['text', 'list', 'quote', 'col-text']) read[`${where}-${part}`] = await metrics(`b-panel-${where}-${part}`);
        read[`${where}-title`] = await metrics(`b-panel-${where}-title`);
      }
      read['popup-list-item'] = await textMetrics(byId(page, 'b-panel-popup-list'));
      read['acc-list-item'] = await textMetrics(byId(page, 'b-panel-acc-list'));
      expect(read).toEqual({
        'popup-text': '14/20', 'popup-list': '14/20', 'popup-quote': '14/20', 'popup-col-text': '14/20', 'popup-title': cardTitle,
        'acc-text': '14/20', 'acc-list': '14/20', 'acc-quote': '14/20', 'acc-col-text': '14/20', 'acc-title': cardTitle,
        'popup-list-item': '14/20', 'acc-list-item': '14/20',
      });
    });
  }

  test('text placed straight in a Popup or an Accordion\'s content is 14px on a 20px line', async ({ page }) => {
    expect({
      popup: await textMetrics(byId(page, 'b-panel-popup-bare')),
      accordion: await textMetrics(byId(page, 'b-panel-acc-bare-1').locator('.vane-accordion-content')),
    }).toEqual({ popup: '14/20', accordion: '14/20' });
  });

  test('the Accordion summary and a Tooltip keep their own sizes', async ({ page }) => {
    const summary = await bySize(s => px(byId(page, `b-acc-${s}-1`).locator('summary'), 'font-size'));
    expect(summary).toEqual([12, 14, 16, 18, 20]);
    // a Tooltip is drawn by a Popup but is a label: its default (sm) text stays 12px on 16px
    const tooltip = byId(page, 'b-panel-tooltip');
    expect([await px(tooltip, 'font-size'), await px(tooltip, 'line-height')]).toEqual([12, 16]);
  });
});
