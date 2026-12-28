import { test, expect, getStyle, type Locator, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['BSizeFixtures', 'BSurfaceFixtures'] });

// Sizes on one scale (fixtures: BSizeFixtures and BSurfaceFixtures in e2e/fixtures/b-fixtures.tsx).
// The controls are 24 / 32 / 36 / 40 / 48 tall, and what sits next to them takes the same steps:
// NavLink, MenuItem and Avatar as tall as a Button, a Chip as tall as a Badge, line heights on the
// 4px grid, one icon size per control size, no text under 11px, one dark field background, one
// font weight per role, and the close button of a Modal one size below its Modal. Each check reads
// the value a reader sees (a box, a computed style) at every size, and each "the same as" is read
// from both elements.

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
type Size = typeof SIZES[number];

/** The height of a Button, and of everything the scale puts next to it. */
const CONTROL = [24, 32, 36, 40, 48];
/** The height of a Badge, which a Chip takes. */
const TOKEN = [16, 20, 24, 28, 32];
/** The icon of a Button of each size. */
const ICON = [14, 16, 16, 16, 20];
/** A line of Text at each size: what a Skeleton, a table cell and a Label line up with. */
const TEXT_LINE = [16, 20, 24, 28, 28];
/** The least size of any text that is not Code or Kbd. */
const FLOOR = 11;

const px = async (locator: Locator, property: string) => parseFloat(await getStyle(locator, property));
const byId = (page: Page, id: string) => page.getByTestId(id);
const bySize = <T>(read: (size: Size) => Promise<T>) => Promise.all(SIZES.map(read));
const round = (n: number) => Math.round(n * 100) / 100;
const height = async (locator: Locator) => round((await locator.boundingBox())!.height);
const width = async (locator: Locator) => round((await locator.boundingBox())!.width);
const lineHeight = (locator: Locator) => px(locator, 'line-height').then(round);
const fontSize = (locator: Locator) => px(locator, 'font-size').then(round);
const weight = (locator: Locator) => getStyle(locator, 'font-weight');

test.beforeEach(async ({ page, testPage }) => {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="b-button-md"]');
});

// ── 6. NavLink and MenuItem ─────────────────────────────────────────────────────────────────────

test.describe('NavLink and MenuItem', () => {
  test('are as tall as a Button of their size, current or not', async ({ page }) => {
    const button = await bySize(s => height(byId(page, `b-button-${s}`)));
    expect(button).toEqual(CONTROL);
    expect({
      navLink: await bySize(s => height(byId(page, `b-navlink-${s}`))),
      navLinkActive: await bySize(s => height(byId(page, `b-navlink-active-${s}`))),
      menuItem: await bySize(s => height(byId(page, `b-menuitem-${s}`))),
      menuItemCurrent: await bySize(s => height(byId(page, `b-menuitem-current-${s}`))),
    }).toEqual({ navLink: button, navLinkActive: button, menuItem: button, menuItemCurrent: button });
  });

  test('set their text at a Button\'s sizes: 14px on 20px at lg, 16px on 24px at xl', async ({ page }) => {
    const text = (id: string) => bySize(async s => `${await fontSize(byId(page, `${id}-${s}`))}/${await lineHeight(byId(page, `${id}-${s}`))}`);
    const button = await text('b-button');
    expect(button).toEqual(['12/16', '14/20', '14/20', '14/20', '16/24']);
    expect({ navLink: await text('b-navlink'), menuItem: await text('b-menuitem') }).toEqual({ navLink: button, menuItem: button });
  });
});

// ── 7. Avatar ───────────────────────────────────────────────────────────────────────────────────

test.describe('Avatar', () => {
  test('is as tall as the controls, its initials on the 2px grid', async ({ page }) => {
    expect({
      width: await bySize(s => width(byId(page, `b-avatar-${s}`))),
      height: await bySize(s => height(byId(page, `b-avatar-${s}`))),
      twoLetters: await bySize(s => fontSize(byId(page, `b-avatar-${s}`))),
      oneLetter: await bySize(s => fontSize(byId(page, `b-avatar1-${s}`))),
    }).toEqual({ width: CONTROL, height: CONTROL, twoLetters: [11, 12, 14, 16, 18], oneLetter: [11, 12, 14, 16, 18] });
  });

  test('an AvatarGroup takes the size: each avatar, the overlap and the "+N" avatar follow', async ({ page }) => {
    for (const [i, size] of SIZES.entries()) {
      const rects = await byId(page, `b-avgroup-${size}`).locator('.vane-avatar').evaluateAll(els => els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, width: r.width, height: r.height, font: parseFloat(getComputedStyle(el).fontSize), text: el.textContent ?? '' };
      }));
      expect([size, rects.map(r => round(r.width))]).toEqual([size, [CONTROL[i], CONTROL[i], CONTROL[i]]]);
      // a quarter of the avatar under the next one
      expect([size, round(rects[1].left - rects[0].left), round(rects[2].left - rects[1].left)]).toEqual([size, CONTROL[i] * 0.75, CONTROL[i] * 0.75]);
      // the count ("+12", three characters) shrinks below the initials but never under 11px
      expect(rects[2].text).toBe('+12');
      expect([size, rects[2].font >= FLOOR, rects[2].font <= rects[0].font]).toEqual([size, true, true]);
    }
  });
});

// ── 8. Chip and Badge ───────────────────────────────────────────────────────────────────────────

test.describe('Chip and Badge', () => {
  test('a Chip is as tall as a Badge of its size', async ({ page }) => {
    const badge = await bySize(s => height(byId(page, `b-badge-${s}`)));
    expect(badge).toEqual(TOKEN);
    expect({
      withIcon: await bySize(s => height(byId(page, `b-chip-${s}`))),
      textOnly: await bySize(s => height(byId(page, `b-chiptext-${s}`))),
    }).toEqual({ withIcon: badge, textOnly: badge });
  });

  test('a Chip\'s text runs 11 to 18px on 14 to 24px lines, inset like a Badge', async ({ page }) => {
    const badgeInline = await bySize(s => px(byId(page, `b-badge-${s}`), 'padding-left'));
    expect(badgeInline).toEqual([6, 8, 10, 12, 14]);
    expect({
      font: await bySize(s => fontSize(byId(page, `b-chiptext-${s}`))),
      line: await bySize(s => lineHeight(byId(page, `b-chiptext-${s}`))),
      inlineStart: await bySize(s => px(byId(page, `b-chiptext-${s}`), 'padding-left')),
      inlineEnd: await bySize(s => px(byId(page, `b-chiptext-${s}`), 'padding-right')),
    }).toEqual({ font: [11, 12, 14, 16, 18], line: [14, 16, 20, 24, 24], inlineStart: badgeInline, inlineEnd: badgeInline });
  });

  test('a Badge\'s and a Chip\'s icons take their text size', async ({ page }) => {
    for (const kind of ['badge', 'chip']) {
      const font = await bySize(s => fontSize(byId(page, `b-${kind}-${s}`)));
      const icon = await bySize(s => width(byId(page, `b-${kind}-${s}`).locator('svg').first()));
      expect([kind, icon]).toEqual([kind, font]);
    }
  });
});

// ── 9. No text under 11px ───────────────────────────────────────────────────────────────────────

test.describe('No text under 11px', () => {
  test('Badge, Chip, Tooltip and Avatar at xs are 11px; nothing at xs is smaller', async ({ page }) => {
    expect({
      badge: await fontSize(byId(page, 'b-badge-xs')),
      chip: await fontSize(byId(page, 'b-chiptext-xs')),
      avatar: await fontSize(byId(page, 'b-avatar-xs')),
      tooltip: await fontSize(byId(page, 'b-tooltip-xs')),
      tooltipLine: await lineHeight(byId(page, 'b-tooltip-xs')),
      tooltipHeight: await height(byId(page, 'b-tooltip-xs')),
    }).toEqual({ badge: 11, chip: 11, avatar: 11, tooltip: 11, tooltipLine: 14, tooltipHeight: 22 });
  });

  test('every text of every component at xs is at least 11px (Code and Kbd follow their sentence)', async ({ page }) => {
    const small = await byId(page, 'b-floor').evaluate((root, floor) => {
      const out: string[] = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const el = t.parentElement;
        if (!t.textContent?.trim() || !el || el.closest('.vane-code, .vane-kbd, code, kbd, .vane-sr-only, .sr-only')) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        const owner = el.closest('[class*="vane-"]');
        const name = owner ? Array.from(owner.classList).filter(c => c.startsWith('vane-')).join('.') : el.tagName;
        if (size < floor) out.push(`${name} "${t.textContent.trim().slice(0, 16)}": ${size}px`);
      }
      return out;
    }, FLOOR);
    // the open xs Tooltip is drawn in the top layer, outside the strip
    const tooltips = await page.locator('[data-tooltip][data-size="xs"]').evaluateAll(els => els.map(el => parseFloat(getComputedStyle(el).fontSize)));
    for (const size of tooltips) if (size < FLOOR) small.push(`vane-popup[data-tooltip] xs: ${size}px`);
    expect(small).toEqual([]);
  });
});

// ── 10. Line heights on the 4px grid ────────────────────────────────────────────────────────────

test.describe('Line heights on the 4px grid', () => {
  test('a Label and a Field\'s label: 16 / 20 / 20 / 20 / 24', async ({ page }) => {
    expect({
      label: await bySize(s => lineHeight(byId(page, `b-label-${s}`).locator('.vane-label-text').first())),
      labelBox: await bySize(s => height(byId(page, `b-label-${s}`).locator('.vane-label-text').first())),
      field: await bySize(s => lineHeight(byId(page, `b-field-${s}`).locator('label').first())),
    }).toEqual({ label: [16, 20, 20, 20, 24], labelBox: [16, 20, 20, 20, 24], field: [16, 20, 20, 20, 24] });
  });

  test('table cells by the table\'s size and by their own: a line of Text', async ({ page }) => {
    expect({
      th: await bySize(s => lineHeight(byId(page, `b-th-${s}`))),
      td: await bySize(s => lineHeight(byId(page, `b-td-${s}`))),
      caption: await bySize(s => lineHeight(byId(page, `b-caption-${s}`))),
      cellSize: await bySize(s => lineHeight(byId(page, `b-tdsize-${s}`))),
    }).toEqual({ th: TEXT_LINE, td: TEXT_LINE, caption: TEXT_LINE, cellSize: TEXT_LINE });
  });

  test('an Alert: text 12 / 14 / 14 / 16 / 18 on 16 / 20 / 20 / 24 / 28, and a Text in it alike', async ({ page }) => {
    const metrics = (id: string) => bySize(async s => `${await fontSize(byId(page, `${id}-${s}`))}/${await lineHeight(byId(page, `${id}-${s}`))}`);
    const want = ['12/16', '14/20', '14/20', '16/24', '18/28'];
    expect({
      alert: await metrics('b-alert'),
      message: await metrics('b-alert-msg'),
      title: await metrics('b-alert-title'),
      body: await metrics('b-alert-body'),
      text: await metrics('b-alert-text'),
    }).toEqual({ alert: want, message: want, title: want, body: want, text: want });
  });
});

// ── 11. MenuLabel ───────────────────────────────────────────────────────────────────────────────

test.describe('MenuLabel', () => {
  test('is set like the MenuItems it labels, at weight 500, and never taller', async ({ page }) => {
    const metrics = (id: string) => bySize(async s => `${await fontSize(byId(page, `${id}-${s}`))}/${await lineHeight(byId(page, `${id}-${s}`))}`);
    const item = await metrics('b-menuitem');
    expect(item).toEqual(['12/16', '14/20', '14/20', '14/20', '16/24']);
    expect(await metrics('b-menulabel')).toEqual(item);
    expect(await bySize(s => weight(byId(page, `b-menulabel-${s}`)))).toEqual(SIZES.map(() => '500'));
    for (const size of SIZES) {
      const [label, menuItem] = [await height(byId(page, `b-menulabel-${size}`)), await height(byId(page, `b-menuitem-${size}`))];
      expect([size, label <= menuItem]).toEqual([size, true]);
    }
  });
});

// ── 12. Label and Field ─────────────────────────────────────────────────────────────────────────

test.describe('Label and Field', () => {
  test('put the same distance between their label and the control: 4 / 6 / 8 / 10 / 12', async ({ page }) => {
    const gap = (label: Locator, control: Locator) => Promise.all([label.boundingBox(), control.boundingBox()]).then(([l, c]) => round(c!.y - (l!.y + l!.height)));
    const label = await bySize(s => gap(byId(page, `b-label-${s}`).locator('.vane-label-text').first(), byId(page, `b-label-input-${s}`)));
    const field = await bySize(s => gap(byId(page, `b-field-${s}`).locator('label').first(), byId(page, `b-field-input-${s}`)));
    expect({ label, field }).toEqual({ label: [4, 6, 8, 10, 12], field: [4, 6, 8, 10, 12] });
  });
});

// ── 13. Skeleton ────────────────────────────────────────────────────────────────────────────────

test.describe('Skeleton', () => {
  test('is one line of Text tall at its size', async ({ page }) => {
    const text = await bySize(s => height(byId(page, `b-skeltext-${s}`)));
    expect(text).toEqual(TEXT_LINE);
    expect(await bySize(s => height(byId(page, `b-skeleton-${s}`)))).toEqual(text);
  });
});

// ── 14. ModalCloseButton ────────────────────────────────────────────────────────────────────────

test.describe('ModalCloseButton', () => {
  test('is a square one size below its Modal, its icon that size\'s', async ({ page }) => {
    // xs -> xs, sm -> xs, md -> sm, lg -> md, xl -> lg
    const below = [0, 0, 1, 2, 3];
    const read = await bySize(async (s) => {
      const button = byId(page, `b-modalclose-${s}`);
      return { width: await width(button), height: await height(button), icon: await width(button.locator('svg').first()) };
    });
    expect(read).toEqual(below.map(i => ({ width: CONTROL[i], height: CONTROL[i], icon: ICON[i] })));
  });
});

// ── 15. Icons ───────────────────────────────────────────────────────────────────────────────────

test.describe('One icon size per control size', () => {
  test('a Button\'s: 14 / 16 / 16 / 16 / 20, in every control that holds an icon', async ({ page }) => {
    const icon = (locator: Locator) => width(locator);
    const button = await bySize(s => icon(byId(page, `b-button-${s}`).locator('svg').first()));
    expect(button).toEqual(ICON);
    const wrapper = (id: string) => byId(page, id).locator('xpath=..');
    expect({
      iconButton: await bySize(s => icon(byId(page, `b-iconbutton-${s}`).locator('svg').first())),
      navLink: await bySize(s => icon(byId(page, `b-navlink-${s}`).locator('svg').first())),
      menuItem: await bySize(s => icon(byId(page, `b-menuitem-${s}`).locator('svg').first())),
      inputSection: await bySize(s => icon(wrapper(`b-inputsec-${s}`).locator('svg').first())),
      selectSection: await bySize(s => icon(wrapper(`b-select-${s}`).locator('svg').first())),
      selectChevron: await bySize(s => icon(wrapper(`b-select-${s}`).locator('.vane-select-chevron'))),
      inputErrorIcon: await bySize(s => icon(wrapper(`b-inputerr-${s}`).locator('.vane-input-error-icon'))),
      fieldErrorIcon: await bySize(s => icon(byId(page, `b-fielderr-${s}`).locator('.vane-input-error-icon'))),
    }).toEqual({
      iconButton: ICON, navLink: ICON, menuItem: ICON, inputSection: ICON, selectSection: ICON,
      selectChevron: ICON, inputErrorIcon: ICON, fieldErrorIcon: ICON,
    });
  });

  test('an Alert\'s leading icon is its text plus 2, the Accordion chevron runs 16 to 24, both on the 2px grid', async ({ page }) => {
    expect({
      alert: await bySize(s => width(byId(page, `b-alert-${s}`).locator('svg').first())),
      chevron: await bySize(s => width(byId(page, `b-acc-${s}-1`).locator('.vane-accordion-chevron'))),
    }).toEqual({ alert: [14, 16, 16, 18, 20], chevron: [16, 18, 20, 22, 24] });
  });
});

// ── 16. One dark field background ───────────────────────────────────────────────────────────────

test.describe('One field background', () => {
  /** A primary outline or ghost Checkbox, Radio and Switch, off and checked, on the page, and
   *  checked on a Card: checked, they keep the field background they paint off (a checked toggle
   *  of another appearance paints that appearance's tint). */
  const PRIMARY_TOGGLES = ['checkbox', 'radio', 'switch'].flatMap(kind => ['outline', 'ghost'].flatMap(variant => [
    `${kind}-primary-${variant}`, `${kind}-primary-${variant}-checked`, `card-${kind}-primary-${variant}-checked`,
  ]));
  /** The fields and toggles that paint the field background: the outline primary text fields, the
   *  box of an unchecked Checkbox and Radio in every variant, the track of an outline or ghost
   *  Switch (a filled one paints its own grey), and a primary outline or ghost toggle checked as
   *  well as off; on the page and on a Card. */
  const FORM_FIELDS = [
    'input', 'textarea', 'select', 'checkbox', 'checkbox-outline', 'checkbox-ghost', 'radio', 'radio-outline', 'radio-ghost', 'switch-outline', 'switch-ghost',
    'card-input', 'card-textarea', 'card-select', 'card-checkbox', 'card-radio', 'card-switch-outline',
    ...PRIMARY_TOGGLES,
  ];

  test('every field and toggle paints the page color in dark, and white in light', async ({ page }) => {
    for (const scheme of ['light', 'dark']) {
      const pageColor = await getStyle(byId(page, `b-fieldbg-page-${scheme}`), 'background-color');
      const read = Object.fromEntries(await Promise.all(FORM_FIELDS.map(async k => [k, await getStyle(byId(page, `b-fieldbg-${scheme}-${k}`), 'background-color')])));
      expect([scheme, read]).toEqual([scheme, Object.fromEntries(FORM_FIELDS.map(k => [k, pageColor]))]);
    }
  });

  // An app changes a color the way CLAUDE.md documents it: the light value on :root (the light
  // region here has no data-theme) and a light-dark() pair on the data-theme elements, after the
  // VaneUI stylesheet. --color-bg-form is the field background, so its value reaches every text
  // field and toggle that paints it, on the page and on a Card, together; --color-bg-primary is the
  // page, so its value changes the page and the Card and no field. A read-only field (the tertiary
  // gray), a filled one (its fill) and a filled Switch (the toggle gray) paint surfaces of their
  // own and follow neither. Read as 8-bit sRGB, so every color format compares alike.
  /** Fields that paint a surface of their own. */
  const OWN_SURFACES = ['input-readonly', 'input-filled', 'switch'];
  const SCHEMES = ['light', 'dark'] as const;
  type Pair = Record<typeof SCHEMES[number], string>;
  const FORM_VALUE: Pair = { light: '#f6f1e7', dark: 'oklch(20% 0 0)' };
  const PAGE_VALUE: Pair = { light: '#eef3fb', dark: 'oklch(24% 0.03 260)' };
  const declare = (token: string, value: Pair) =>
    `:root { ${token}: ${value.light}; } :root[data-theme], [data-theme]:not(:root) { ${token}: light-dark(${value.light}, ${value.dark}); }`;

  /** Each element's background (`b-fieldbg-<scheme>-<key>`, or the id as given) as 8-bit sRGB. */
  const backgrounds = (page: Page, ids: string[]) => page.evaluate((ids) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgb = (color: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(','); };
    return Object.fromEntries(ids.map(id => [id, rgb(getComputedStyle(document.querySelector(`[data-testid="${id}"]`)!).backgroundColor)]));
  }, ids);
  /** A color literal as 8-bit sRGB, the way `backgrounds` reads one. */
  const literal = (page: Page, color: string) => page.evaluate((color) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(',');
  }, color);
  const idsOf = (keys: string[]) => SCHEMES.flatMap(scheme => keys.map(k => `b-fieldbg-${scheme}-${k}`));
  /** Declares a token, with transitions off first: a field and a Switch transition their
   *  background, so a color read right after the declaration is a step of that transition. */
  const override = async (page: Page, token: string, value: Pair) => {
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
    await page.addStyleTag({ content: declare(token, value) });
  };

  // The open list of an outline primary Select is a raised surface, like a Menu dropdown and a
  // Card (the page color in the light scheme, one step above the page in the dark one), not the
  // field color the field paints: an app's --color-bg-form moves the field and leaves the list
  // with the other raised surfaces, and an app's --color-bg-primary moves the list with them.
  /** The Selects whose list is read: on the page and on a Card. */
  const SELECTS = ['select', 'card-select'];
  /** What the list of each Select paints, as 8-bit sRGB: an option that is not selected (what an
   *  engine that draws the list itself paints it with too), and the list box itself
   *  (`::picker(select)`) where the engine draws one: `appearance: base-select` with the
   *  `overflow-clip-margin` its rules lean on, the condition of the block in rules.css. */
  const lists = (page: Page) => page.evaluate((ids) => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    const rgb = (color: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(','); };
    const picker = CSS.supports('appearance', 'base-select') && CSS.supports('overflow-clip-margin', 'content-box');
    const out: Record<string, string> = {};
    for (const id of ids) {
      const select = document.querySelector(`[data-testid="${id}"]`) as HTMLSelectElement;
      const option = Array.from(select.options).find(o => !o.selected)!;
      out[`${id} option`] = rgb(getComputedStyle(option).backgroundColor);
      if (picker) out[`${id} list`] = rgb(getComputedStyle(select, '::picker(select)').backgroundColor);
    }
    return out;
  }, idsOf(SELECTS));
  /** The raised surface of each scheme (its Card), for every part `lists` reads. */
  const raisedFor = async (page: Page, read: Record<string, string>) => {
    const cards = await backgrounds(page, SCHEMES.map(scheme => `b-fieldbg-card-${scheme}`));
    return Object.fromEntries(Object.keys(read).map(part => [part, cards[`b-fieldbg-card-${SCHEMES.find(scheme => part.startsWith(`b-fieldbg-${scheme}-`))}`]]));
  };

  test('the open list of an outline primary Select is a raised surface, like a Menu dropdown: the page color in light, a step above the page in dark', async ({ page }) => {
    const surfaces = await backgrounds(page, SCHEMES.flatMap(scheme => [`b-fieldbg-page-${scheme}`, `b-fieldbg-card-${scheme}`]));
    // the premise: a raised surface is the page color in light and apart from it in dark
    expect(surfaces['b-fieldbg-card-light'], 'a light Card paints the page color').toBe(surfaces['b-fieldbg-page-light']);
    expect(surfaces['b-fieldbg-card-dark'], 'a dark Card is a step above the page').not.toBe(surfaces['b-fieldbg-page-dark']);
    const read = await lists(page);
    expect(read).toEqual(await raisedFor(page, read));
  });

  test('an app\'s --color-bg-form reaches every text field and toggle together, checked or not, in light and dark, and not the fields with surfaces of their own or the open list of a Select', async ({ page }) => {
    const ownBefore = await backgrounds(page, idsOf(OWN_SURFACES));
    await override(page, '--color-bg-form', FORM_VALUE);
    const want: Record<string, string> = {};
    for (const scheme of SCHEMES) {
      const value = await literal(page, FORM_VALUE[scheme]);
      for (const k of FORM_FIELDS) want[`b-fieldbg-${scheme}-${k}`] = value;
    }
    expect.soft(await backgrounds(page, idsOf(FORM_FIELDS)), 'the fields and toggles that paint the field background').toEqual(want);
    expect.soft(await backgrounds(page, idsOf(OWN_SURFACES)), 'a read-only, a filled field and a filled Switch keep their own surfaces').toEqual(ownBefore);
    const read = await lists(page);
    expect(read, 'the open list of a Select stays a raised surface, like a Menu dropdown').toEqual(await raisedFor(page, read));
  });

  test('an app\'s --color-bg-primary changes the page, a Card and the open list of a Select, and no text field or toggle, checked or not', async ({ page }) => {
    const before = await backgrounds(page, idsOf([...FORM_FIELDS, ...OWN_SURFACES]));
    await override(page, '--color-bg-primary', PAGE_VALUE);
    // the value is in force: the page paints it, and a light Card (a dark Card is one step above)
    const pages = await backgrounds(page, SCHEMES.map(scheme => `b-fieldbg-page-${scheme}`).concat('b-fieldbg-card-light'));
    expect(pages).toEqual({
      'b-fieldbg-page-light': await literal(page, PAGE_VALUE.light),
      'b-fieldbg-page-dark': await literal(page, PAGE_VALUE.dark),
      'b-fieldbg-card-light': await literal(page, PAGE_VALUE.light),
    });
    expect.soft(await backgrounds(page, idsOf([...FORM_FIELDS, ...OWN_SURFACES])), 'the fields and toggles').toEqual(before);
    const read = await lists(page);
    expect(read, 'the open list of a Select moves with the raised surfaces, like a Menu dropdown').toEqual(await raisedFor(page, read));
  });

  test('the edges of the toggles keep 3:1 on the dark page and on their own background', async ({ page }) => {
    const low = await page.evaluate((fields) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgb = (color: string) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)); };
      const lum = (c: number[]) => { const l = c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
      const ratio = (a: string, b: string) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const out: string[] = [];
      const pageColor = getComputedStyle(document.querySelector('[data-testid="b-fieldbg-page-dark"]')!).backgroundColor;
      for (const k of fields) {
        const el = document.querySelector(`[data-testid="b-fieldbg-dark-${k}"]`)!;
        const style = getComputedStyle(el);
        for (const [what, under] of [['page', pageColor], ['own background', style.backgroundColor]]) {
          const r = ratio(style.borderTopColor, under);
          if (r < 3) out.push(`${k} on its ${what}: ${r.toFixed(2)}:1`);
        }
      }
      return out;
    }, ['checkbox', 'checkbox-outline', 'radio', 'radio-outline', 'switch-outline', ...PRIMARY_TOGGLES.filter(k => !k.startsWith('card-'))]);
    expect(low).toEqual([]);
  });
});

// ── 17. One font weight per role ────────────────────────────────────────────────────────────────

test.describe('One font weight per role', () => {
  test('500 on controls, tokens and labels; 400 on body-like items; 600 on the current item', async ({ page }) => {
    const all = (id: (s: Size) => Locator) => bySize(s => weight(id(s)));
    const w = (value: string) => SIZES.map(() => value);
    expect({
      button: await all(s => byId(page, `b-button-${s}`)),
      iconButton: await all(s => byId(page, `b-iconbutton-${s}`)),
      segment: await all(s => byId(page, `b-seg-${s}-b`).locator('xpath=ancestor::label[1]')),
      badge: await all(s => byId(page, `b-badge-${s}`)),
      chip: await all(s => byId(page, `b-chiptext-${s}`)),
      kbd: await all(s => byId(page, `b-kbd-${s}`)),
      label: await all(s => byId(page, `b-label-${s}`).locator('.vane-label-text').first()),
      fieldLabel: await all(s => byId(page, `b-field-${s}`).locator('label').first()),
      th: await all(s => byId(page, `b-th-${s}`)),
      accordionSummary: await all(s => byId(page, `b-acc-${s}-1`).locator('summary')),
      menuLabel: await all(s => byId(page, `b-menulabel-${s}`)),
      navLink: await all(s => byId(page, `b-navlink-${s}`)),
      menuItem: await all(s => byId(page, `b-menuitem-${s}`)),
      tooltip: await all(s => byId(page, `b-tooltip-${s}`)),
      code: await all(s => byId(page, `b-code-${s}`)),
      navLinkActive: await all(s => byId(page, `b-navlink-active-${s}`)),
      menuItemCurrent: await all(s => byId(page, `b-menuitem-current-${s}`)),
    }).toEqual({
      button: w('500'), iconButton: w('500'), segment: w('500'), badge: w('500'), chip: w('500'), kbd: w('500'),
      label: w('500'), fieldLabel: w('500'), th: w('500'), accordionSummary: w('500'), menuLabel: w('500'),
      navLink: w('400'), menuItem: w('400'), tooltip: w('400'), code: w('400'),
      navLinkActive: w('600'), menuItemCurrent: w('600'),
    });
  });
});

// ── Five sizes, five steps ──────────────────────────────────────────────────────────────────────
//
// A size prop a reader moves from one step to the next changes what they see: two sizes that paint
// the same box, gap or text are one size under two names, and a step of half a pixel is drawn
// blurred or rounded differently by each engine. So each of these runs up at every step, in whole
// pixels where the box is drawn on its own, on a desktop and on a phone.

const rising = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1]);
const whole = (n: number) => Math.abs(n - Math.round(n)) < 0.02;

for (const viewport of [1280, 375]) {
  test.describe(`Five sizes, five steps (${viewport}px)`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport, height: 900 });
      // settle the transitions; the Spinner turns for ever, and an endless animation cannot finish
      await page.evaluate(() => document.getAnimations().forEach(a => { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); }));
    });

    test('a Checkbox and a Radio box run 14 / 15 / 16 / 18 / 20px, square', async ({ page }) => {
      const box = (id: string) => bySize(async s => {
        const b = (await byId(page, `${id}-${s}`).boundingBox())!;
        return `${round(b.width)}x${round(b.height)}`;
      });
      const want = ['14x14', '15x15', '16x16', '18x18', '20x20'];
      expect({ checkbox: await box('b-checkbox'), radio: await box('b-radio') }).toEqual({ checkbox: want, radio: want });
    });

    test('a Badge sets its text like a Chip of its height: 11 / 12 / 14 / 16 / 18px', async ({ page }) => {
      const badge = await bySize(s => fontSize(byId(page, `b-badge-${s}`)));
      const chip = await bySize(s => fontSize(byId(page, `b-chiptext-${s}`)));
      expect({ badge, chip }).toEqual({ badge: [11, 12, 14, 16, 18], chip: [11, 12, 14, 16, 18] });
    });

    test('an Alert widens the gap between its icon and its message at every step, in whole pixels', async ({ page }) => {
      const gap = await bySize(s => px(byId(page, `b-alert-${s}`), 'column-gap'));
      expect({ gap, rising: rising(gap), whole: gap.every(whole) }).toEqual({ gap, rising: true, whole: true });
    });

    test('a Tooltip sets its text larger at every step', async ({ page }) => {
      const font = await bySize(s => fontSize(byId(page, `b-tooltip-${s}`)));
      expect({ font, rising: rising(font) }).toEqual({ font, rising: true });
    });

    test('a Spinner is 12 / 14 / 16 / 20 / 24px, in whole pixels', async ({ page }) => {
      // its laid-out size: the box on screen grows and shrinks as the turning Spinner rotates
      const spinner = await bySize(async s => `${round(await px(byId(page, `b-spinner-${s}`), 'width'))}x${round(await px(byId(page, `b-spinner-${s}`), 'height'))}`);
      expect(spinner).toEqual(['12x12', '14x14', '16x16', '20x20', '24x24']);
    });

    test('a table cell is a whole number of pixels tall at every size, by the table\'s size and by its own', async ({ page }) => {
      const heights = {
        td: await bySize(s => height(byId(page, `b-td-${s}`))),
        th: await bySize(s => height(byId(page, `b-th-${s}`))),
        cellSize: await bySize(s => height(byId(page, `b-tdsize-${s}`))),
      };
      const fractional = Object.entries(heights).flatMap(([kind, hs]) => hs.map((h, i) => ({ kind, size: SIZES[i], h })).filter(x => !whole(x.h)));
      expect(fractional).toEqual([]);
    });
  });
}

// ── The headings: whole lines on the 4px grid, every size a step ────────────────────────────────
//
// CLAUDE.md: "lines on the 4px grid, in whole pixels at every width" and "every size is a step apart
// from the next". A heading's line is the box it is drawn in: a fractional one (25.2px) puts every
// line after it off the grid and is drawn on a different pixel by each engine, and two sizes that
// set the same text on a phone are one size there. Title, SectionTitle and PageTitle each change
// their size per width (desktop from 1024px, tablet from 768px, phone below), so each is read on a
// desktop, a tablet and a phone, on the page (a Card would set a Title at the panel scale).

const HEADINGS = [
  { name: 'Title', id: 'b-title' },
  { name: 'SectionTitle', id: 'b-sectiontitle' },
  { name: 'PageTitle', id: 'b-pagetitle' },
] as const;

for (const viewport of [1280, 900, 375]) {
  test.describe(`The headings: whole lines, every size a step (${viewport}px)`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport, height: 900 });
    });

    for (const { name, id } of HEADINGS) {
      test(`a ${name} sets its lines in whole pixels on the 4px grid, none shorter than its text, and its text larger at every step`, async ({ page }) => {
        const font = await bySize(s => fontSize(byId(page, `${id}-${s}`)));
        const line = await bySize(s => lineHeight(byId(page, `${id}-${s}`)));
        const sizes = SIZES.map((s, i) => `${s} ${font[i]}/${line[i]}`);
        const offGrid = sizes.filter((_, i) => !(whole(line[i]) && Math.round(line[i]) % 4 === 0));
        const shorterThanText = sizes.filter((_, i) => line[i] < font[i]);
        expect({ sizes, offGrid, shorterThanText, rising: rising(font) })
          .toEqual({ sizes, offGrid: [], shorterThanText: [], rising: true });
      });
    }
  });
}

// ── Every text on the type scale, in every context that sets one ────────────────────────────────
//
// CLAUDE.md: "no text under 11px, the lines of Text, Title, SectionTitle and PageTitle on the 4px
// grid, in whole pixels at every width", and every size a step apart from the next. Two scales broke
// it: a Title in a Card, Modal, Popup or Accordion content at md was 18px on a 26px line, and a
// sized Text in an Alert took a shifted size and kept its own size's line ratio (12px on 17.14px,
// 16 on 24.89, 18 on 25.2; in an xl Alert 16 on 22.86 and 20 on 31.11), with `<Text xs>` at 8 to
// 10px in an xs, sm or md Alert. Decided: the panel md Title is 18px on a 24px line, and every
// Text size in every Alert size has a whole line on the 4px grid, no shorter than its text, with
// no text under 11px. Each typography component at every size, in every context that sets a scale
// (B_TYPE_CONTEXTS in fixtures/b-fixtures.tsx, BTypeScaleFixtures: the page, a Card and its parts,
// a Modal's parts, a Popup, an Accordion's content, an Alert of each size), straight in it and one
// Col deeper, on a desktop, a tablet and a phone.

const TYPE_KINDS = ['text', 'title', 'sectionTitle', 'pageTitle'] as const;
const TYPE_CONTEXTS = [
  'page', 'card', 'card-header', 'card-body', 'card-footer', 'modal-header', 'modal-body', 'modal-footer',
  'popup', 'accordion', ...SIZES.map(size => `alert-${size}`),
].flatMap(ctx => [ctx, `${ctx}-col`]);
/** The panels: an unsized (md) Text there is the size of a `Text sm`, 14px, by design (CLAUDE.md:
 *  "an unsized Text, List or Blockquote is 14px, the size of `Text sm` ... md is the default, so it is
 *  14px there too"), so md may equal sm for a Text in these contexts and nowhere else. */
const PANEL_CONTEXT = /^(card|modal|popup|accordion)/;

type TypeReading = { id: string; font: number; line: number };

async function readTypeScale(page: Page): Promise<Record<string, TypeReading>> {
  const readings = await page.locator('[data-type-scale]').evaluateAll(els => els.map(el => {
    const style = getComputedStyle(el);
    return { id: (el as HTMLElement).dataset.typeScale!, font: parseFloat(style.fontSize), line: parseFloat(style.lineHeight) };
  }));
  return Object.fromEntries(readings.map(r => [r.id, { ...r, font: round(r.font), line: round(r.line) }]));
}

for (const viewport of [1280, 900, 375]) {
  test.describe(`Every text on the type scale, in every context (${viewport}px)`, () => {
    test.use({ sections: ['BSizeFixtures', 'BTypeScaleFixtures'] });
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport, height: 900 });
      await page.waitForSelector('[data-type-scale="modal-footer-col/pageTitle-xl"]');
    });

    test('no text under 11px, every line a whole number of pixels on the 4px grid and no shorter than its text', async ({ page }) => {
      const read = await readTypeScale(page);
      expect(Object.keys(read)).toHaveLength(TYPE_CONTEXTS.length * TYPE_KINDS.length * SIZES.length);
      const problems = Object.values(read).flatMap(({ id, font, line }) => {
        const out: string[] = [];
        if (font < FLOOR) out.push(`${id}: ${font}px text`);
        if (!(whole(line) && Math.round(line) % 4 === 0)) out.push(`${id}: ${font}px on a ${line}px line`);
        else if (line < font) out.push(`${id}: a ${line}px line under ${font}px text`);
        return out;
      });
      expect(problems).toEqual([]);
    });

    test('every size sets its text larger than the size below it, in every context', async ({ page }) => {
      const read = await readTypeScale(page);
      const problems: string[] = [];
      for (const ctx of TYPE_CONTEXTS) {
        for (const kind of TYPE_KINDS) {
          const font = SIZES.map(size => read[`${ctx}/${kind}-${size}`]?.font ?? NaN);
          for (let i = 1; i < SIZES.length; i++) {
            if (font[i] > font[i - 1]) continue;
            // sizes held at the 11px floor share it (the smallest text of an xs Alert)
            if (font[i] === FLOOR && font[i - 1] === FLOOR) continue;
            if (kind === 'text' && SIZES[i] === 'md' && PANEL_CONTEXT.test(ctx) && font[i] === font[i - 1]) continue;
            problems.push(`${ctx}/${kind}: ${SIZES[i - 1]} ${font[i - 1]}px, ${SIZES[i]} ${font[i]}px`);
          }
        }
      }
      expect(problems).toEqual([]);
    });
  });
}

// ── Badge dot: whole pixels, centered ───────────────────────────────────────────────────────────
//
// The dot was sized in em (half the text size before the text, 0.625em with no text), so with the
// Badge's text at 11 / 12 / 14 / 16 / 18px a dot-only Badge was 6.875 / 7.5 / 8.75 / 10 / 11.25px
// and a dot next to text 5.5 / 6 / 7 / 8 / 9px: a circle on fractional pixels, drawn soft and of a
// size no other mark has. Decided: both are a whole number of pixels, a dot-only Badge 7 / 8 / 9 /
// 10 / 11px and a dot with text 6 / 6 / 7 / 8 / 9px, and the dot is centered on the Badge in
// layout: the center of its box within half a pixel of the Badge's (vertically for a dot before
// the text, both ways for a dot-only Badge). An odd dot in an even Badge (7px in the 24px Badge at
// md, 9px in the 32px one at xl) cannot sit on whole pixels and be centered at once, so the layout
// box is what is checked, not the pixels the browser paints (fixtures: b-badgedot-*, b-dotonly-*).

const DOT_ONLY = [7, 8, 9, 10, 11];
const DOT_WITH_TEXT = [6, 6, 7, 8, 9];

type Box = { x: number; y: number; width: number; height: number };

/** A Badge and its dot as layout boxes (getBoundingClientRect), in viewport pixels. Where the
 *  Badge draws a ::before (the dot before the text), the dot is read from a stand-in: an element
 *  given every computed property of the ::before, put where the ::before is while the ::before is
 *  hidden ([data-dot-stand-in] below), so it is laid out as the ::before is. Where it draws none,
 *  the Badge is the dot (a dot-only Badge). */
const dotBox = (badge: Locator) => badge.evaluate(el => {
  const box = (r: DOMRect) => ({ x: r.x, y: r.y, width: r.width, height: r.height });
  const before = getComputedStyle(el, '::before');
  if (before.display === 'none' || before.content === 'none') {
    const own = box(el.getBoundingClientRect());
    return { badge: own, dot: own, before: false };
  }
  // an element no rule of the library selects, so only the copied style lays it out
  const standIn = document.createElement('dot-stand-in');
  for (let i = 0; i < before.length; i++) {
    if (before[i] !== 'content') standIn.style.setProperty(before[i], before.getPropertyValue(before[i]));
  }
  el.setAttribute('data-dot-stand-in', '');
  el.prepend(standIn);
  try {
    return { badge: box(el.getBoundingClientRect()), dot: box(standIn.getBoundingClientRect()), before: true };
  } finally {
    standIn.remove();
    el.removeAttribute('data-dot-stand-in');
  }
});

/** How far the center of the dot's box is from the center of the Badge's, across and down. */
const offCenter = ({ badge, dot }: { badge: Box; dot: Box }) => ({
  x: round(Math.abs(dot.x + dot.width / 2 - (badge.x + badge.width / 2))),
  y: round(Math.abs(dot.y + dot.height / 2 - (badge.y + badge.height / 2))),
});

for (const viewport of [1280, 375]) {
  test.describe(`The Badge dot (${viewport}px)`, () => {
    // the dots are in BSizeFixtures
    test.use({ sections: ['BSizeFixtures'] });
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: viewport, height: 900 });
      await page.addStyleTag({ content: '[data-dot-stand-in]::before { display: none !important; }' });
    });

    test('a dot-only Badge is a whole-pixel circle: 7 / 8 / 9 / 10 / 11px, outline and filled, centered on the Badge', async ({ page }) => {
      const box = (id: string) => bySize(async s => {
        const b = (await byId(page, `${id}-${s}`).boundingBox())!;
        return `${round(b.width)}x${round(b.height)}`;
      });
      const problems: string[] = [];
      for (const id of ['b-dotonly', 'b-dotonly-filled']) {
        for (const s of SIZES) {
          const off = offCenter(await dotBox(byId(page, `${id}-${s}`)));
          if (off.x > 0.5 || off.y > 0.5) problems.push(`${id}-${s}: the dot's center is ${off.x}px across and ${off.y}px down off the Badge's center`);
        }
      }
      const want = DOT_ONLY.map(d => `${d}x${d}`);
      expect({ outline: await box('b-dotonly'), filled: await box('b-dotonly-filled'), problems }).toEqual({ outline: want, filled: want, problems: [] });
    });

    test('a dot before the text is a whole-pixel circle, 6 / 6 / 7 / 8 / 9px, centered on the Badge\'s middle', async ({ page }) => {
      const problems: string[] = [];
      const sizes: Record<string, string[]> = {};
      for (const id of ['b-badgedot', 'b-badgedot-success']) {
        sizes[id] = await bySize(async s => {
          const before = await byId(page, `${id}-${s}`).evaluate(el => {
            const style = getComputedStyle(el, '::before');
            return [parseFloat(style.width), parseFloat(style.height)];
          });
          return `${round(before[0])}x${round(before[1])}`;
        });
        for (const s of SIZES) {
          const read = await dotBox(byId(page, `${id}-${s}`));
          if (!read.before) { problems.push(`${id}-${s}: no dot drawn before the text`); continue; }
          const off = offCenter(read);
          if (off.y > 0.5) problems.push(`${id}-${s}: the dot's center is ${off.y}px off the Badge's middle`);
        }
      }
      const want = DOT_WITH_TEXT.map(d => `${d}x${d}`);
      expect({ sizes, problems }).toEqual({ sizes: { 'b-badgedot': want, 'b-badgedot-success': want }, problems: [] });
    });
  });
}
