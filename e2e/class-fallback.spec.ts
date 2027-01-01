import AxeBuilder from '@axe-core/playwright';
import { test, expect, endAnimations, type Page } from './base';
import type { Look } from './fixtures/class-fallback-fixtures';

// A class of the app takes a theme class out. With no rule for it on the page, the component keeps its look.

test.use({ sections: ['ClassFallbackFixtures'] });
test.describe.configure({ timeout: 90_000 });

// The fixture stylesheet is built from this file too, so a class name is put together at run time.
const utility = (...parts: string[]) => parts.join('-');
const at = (variant: string, cls: string) => `${variant}:${cls}`;

type AppClass = { cls: string; declarations: string; media?: string; state?: string };

const FUCHSIA = 'rgb(168, 0, 183)';
const LIME = 'rgb(73, 125, 0)';
const BELOW_TABLET = '(width < 64rem)';
const PADDING = { cls: utility('p', '11'), declarations: 'padding: 44px' };
const GAP = { cls: utility('gap', '11'), declarations: 'gap: 44px' };
const FONT_SIZE = { cls: utility('text', '6xl'), declarations: 'font-size: 60px; line-height: var(--tw-leading, 62px)' };
const BORDER = { cls: utility('border', '8'), declarations: 'border-width: 8px' };
const BORDER_COLOR = { cls: utility('border', 'lime', '700'), declarations: `border-color: ${LIME}` };
const SHADOW = { cls: utility('shadow', '2xl'), declarations: '--tw-shadow: 0 25px 50px 0 rgb(0, 0, 0); box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)' };
const WIDTH = { cls: utility('w', '72'), declarations: 'width: 288px' };
const HEIGHT = { cls: utility('h', '28'), declarations: 'height: 112px' };
const CORNERS = { cls: utility('rounded', '4xl'), declarations: 'border-radius: 32px' };
const BACKGROUND = { cls: utility('bg', 'fuchsia', '700'), declarations: `background-color: ${FUCHSIA}` };
const COLOR = { cls: utility('text', 'lime', '700'), declarations: `color: ${LIME}` };
const LINE_HEIGHT = { cls: utility('leading', '11'), declarations: '--tw-leading: 44px; line-height: 44px' };
const EXACT_FONT_SIZE = { cls: utility('text', '[37px]'), declarations: 'font-size: 37px' };
const SIDES = { cls: utility('px', '7'), declarations: 'padding-inline: 28px' };
const START = { cls: utility('ps', '9'), declarations: 'padding-inline-start: 36px' };
const COLUMN_GAP = { cls: utility('gap', 'x', '7'), declarations: 'column-gap: 28px' };
const TABLET_PADDING = { cls: at('max-tablet', utility('py', '9')), declarations: 'padding-block: 36px', media: BELOW_TABLET };
const TABLET_SIDES = { cls: at('max-tablet', utility('px', '9')), declarations: 'padding-inline: 36px', media: BELOW_TABLET };
const TABLET_GAP = { cls: at('max-tablet', utility('gap', '9')), declarations: 'gap: 36px', media: BELOW_TABLET };
const TABLET_FONT_SIZE = { cls: at('max-tablet', utility('text', '[37px]')), declarations: 'font-size: 37px', media: BELOW_TABLET };
const HOVER_BACKGROUND = { cls: at('hover', BACKGROUND.cls), declarations: BACKGROUND.declarations, state: ':hover' };
const HOVER_COLOR = { cls: at('hover', COLOR.cls), declarations: COLOR.declarations, state: ':hover' };
const PRESSED_BACKGROUND = { cls: at('active', BACKGROUND.cls), declarations: BACKGROUND.declarations, state: ':active' };
const CURSOR = { cls: utility('cursor', 'grab'), declarations: 'cursor: grab' };
const SIX_LINES = { cls: utility('line', 'clamp', '6'), declarations: 'overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 6' };
const ELLIPSIS = { cls: utility('text', 'ellipsis'), declarations: 'text-overflow: ellipsis' };
const TRANSPARENT = { cls: utility('bg', 'transparent'), declarations: 'background-color: transparent' };
const SEE_THROUGH = { cls: utility('bg', 'white/10'), declarations: 'background-color: rgb(255 255 255 / 0.1)' };
const WRITTEN_OUT = { cls: utility('bg', '[rgb(0,0,0,0.2)]'), declarations: 'background-color: rgb(0, 0, 0, 0.2)' };
const HALF_WIDTH = { cls: utility('w', '1/2'), declarations: 'width: 50%' };
const ICON_SIZE = { cls: utility('size', '5'), declarations: 'width: 20px; height: 20px' };
const FOCUS_COLOR = { cls: at('focus-visible', utility('outline', 'lime', '700')), declarations: `outline-color: ${LIME}`, state: ':focus-visible' };

const list = (...classes: AppClass[]) => classes.map(c => c.cls).join(' ');

const EVERY_VALUE = [PADDING, GAP, FONT_SIZE, BORDER, BORDER_COLOR, SHADOW, WIDTH, HEIGHT];
const ONE_PART = [SIDES, START, COLUMN_GAP, EXACT_FONT_SIZE, LINE_HEIGHT];
const ONE_WIDTH = [TABLET_PADDING, TABLET_SIDES, TABLET_GAP, TABLET_FONT_SIZE];
const STATES = [HOVER_BACKGROUND, HOVER_COLOR, PRESSED_BACKGROUND, FOCUS_COLOR];
const COLORS = [BACKGROUND, COLOR];
const OF_A_PART = [CURSOR, SIX_LINES, ELLIPSIS];
const ALL = [...EVERY_VALUE, ...ONE_PART, ...ONE_WIDTH, ...STATES, ...COLORS, ...OF_A_PART, SEE_THROUGH, WRITTEN_OUT, HALF_WIDTH, ICON_SIZE, CORNERS];

const DISABLED = ['Button', 'IconButton', 'NavLink', 'MenuItem', 'Chip', 'Badge', 'Code', 'Kbd', 'Mark'].map(name => [name, { disabled: true }] as const);
const CUT = [
  ...['Text', 'Title', 'SectionTitle', 'PageTitle', 'Link', 'Label', 'Blockquote', 'ListItem'].flatMap(name => [[name, { lineClamp2: true }], [name, { truncate: true }]] as const),
  ['NavLink', { truncate: true }] as const,
];

const LOOK = [
  'width', 'height', 'min-width', 'display', 'opacity',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'row-gap', 'column-gap',
  'font-size', 'line-height', 'font-weight', 'letter-spacing', 'color', 'background-color', 'background-image', 'box-shadow',
  ...['top', 'right', 'bottom', 'left'].flatMap(side => ['width', 'style', 'color'].map(part => `border-${side}-${part}`)),
  'outline-width', 'outline-style', 'outline-color', 'cursor',
];
const PAINT = [
  'color', 'background-color', 'background-image', 'box-shadow', 'opacity', 'fill', 'stroke',
  'border-top-color', 'border-left-color', 'outline-style', 'outline-color',
];
const CUTTING = [
  'overflow-x', 'overflow-y', 'overflow-clip-margin', 'clip-path', 'contain', 'white-space', 'text-overflow', '-webkit-line-clamp',
];
// which segment the sliding surface of a SegmentedControl goes to, and whether that one paints its own
const SLIDE = ['anchor-name', 'background-color', 'box-shadow'];
const CORNER_LOOK = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'corner-top-left-shape', 'corner-bottom-right-shape'];

async function open(page: Page, testPage: string, look: Look) {
  await page.goto(`${testPage}&look=${encodeURIComponent(JSON.stringify(look))}`);
  // the cell of a popup without a trigger is empty
  await page.waitForSelector('[data-cf]', { state: 'attached' });
  await page.evaluate(() => {
    for (const animation of document.getAnimations().filter(a => a.timeline === document.timeline)) {
      animation.pause();
      animation.currentTime = 0;
    }
  });
}

/** Where a component with classes looks different from the one without: `Card filled [1] .vane-text: color red -> blue`. */
const differences = (page: Page, properties: readonly string[] = LOOK) =>
  page.evaluate((properties) => {
    const read = (cell: HTMLElement) => {
      const marked = document.querySelector(`.${cell.dataset.cfId}`)!;
      // a floating component is drawn at the end of <body>, not in its cell
      const root = cell.contains(marked) ? cell : marked;
      return [root, ...root.querySelectorAll('*')].flatMap(el => [undefined, '::before', '::after', '::placeholder'].map((pseudo) => {
        const part = `${el === marked ? 'itself' : `.${[...el.classList].find(c => c.startsWith('vane-')) ?? el.localName}`}${pseudo ?? ''}`;
        const style = getComputedStyle(el, pseudo);
        const drawn = pseudo === '::placeholder' ? el.matches('[placeholder]') : !pseudo || !['none', 'normal'].includes(style.content);
        return { part, values: drawn ? properties.map(p => style.getPropertyValue(p)) : null };
      }));
    };
    const cells = [...document.querySelectorAll<HTMLElement>('[data-cf]')];
    const bare = new Map(cells.filter(c => c.dataset.cfAt === '0').map(c => [c.dataset.cf, read(c)]));
    const found = new Set<string>();
    for (const cell of cells.filter(c => c.dataset.cfAt !== '0')) {
      read(cell).forEach(({ part, values: style }, i) => {
        const base = bare.get(cell.dataset.cf)![i].values;
        const name = `${cell.dataset.cf} [${cell.dataset.cfAt}] ${part}`;
        if (!style || !base) {
          if (style !== base) found.add(`${name} came or went`);
          return;
        }
        properties.forEach((p, k) => {
          if (style[k] !== base[k]) found.add(`${name}: ${p} ${base[k]} -> ${style[k]}`);
        });
      });
    }
    return [...found];
  }, properties);

/** How the component itself looks focused, hovered and pressed. */
async function looksOf(page: Page, name: string, at: number) {
  const cell = page.locator(`[data-cf="${name}"][data-cf-at="${at}"]`);
  const component = page.locator(`.${await cell.getAttribute('data-cf-id')}`);
  const read = async () => {
    await endAnimations(page);
    return component.evaluate((el, properties) => {
      const style = getComputedStyle(el);
      return Object.fromEntries(properties.map(p => [p, style.getPropertyValue(p)]));
    }, LOOK);
  };
  await page.keyboard.press('Tab');
  await component.focus();
  const focused = await read();
  await component.blur();
  await component.hover();
  const hovered = await read();
  await page.mouse.down();
  const pressed = await read();
  await page.mouse.move(0, 0);
  await page.mouse.up();
  return { focused, hovered, pressed };
}

const STATES_OF_A_CONTROL: Record<string, string[]> = {
  'at rest': [], focused: ['focus', 'focus-visible'], hovered: ['hover'], pressed: ['hover', 'active'],
};

/** `differences` in PAINT on the surfaces and what sits in them, at rest and what more there is in every other state. */
async function surfaceDifferences(page: Page, ignore: (difference: string) => boolean = () => false) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-cf] :is(a, button, input, select, textarea, summary, tr)' });
  const found: Record<string, readonly string[]> = {};
  const atRest = new Set<string>();
  for (const [state, forcedPseudoClasses] of Object.entries(STATES_OF_A_CONTROL)) {
    await Promise.all(nodeIds.map(nodeId => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses })));
    await endAnimations(page);
    const all = (await differences(page, PAINT)).filter(difference => !ignore(difference) && !atRest.has(difference));
    found[state] = firstOf(all);
    if (state === 'at rest') all.forEach(difference => atRest.add(difference));
  }
  await cdp.detach();
  return found;
}

/** What the `vane-fallback:` classes change on the page: `Card filled [1]: padding-top 44px -> 24px`. */
async function withoutFallbacks(page: Page) {
  const properties = [...LOOK, ...CORNER_LOOK, ...CUTTING];
  const read = async () => {
    await endAnimations(page);
    return page.evaluate(properties => [...document.querySelectorAll<HTMLElement>('[data-cf], [popover]')].flatMap(root =>
      [root, ...root.querySelectorAll('*')].map((el) => {
        const style = getComputedStyle(el);
        const name = root.dataset.cf ? `${root.dataset.cf} [${root.dataset.cfAt}]` : root.classList[0];
        return { name, values: properties.map(p => style.getPropertyValue(p)) };
      })), properties);
  };
  const withThem = await read();
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('[class*="vane-fallback:"]')) {
      el.setAttribute('data-cf-classes', el.getAttribute('class')!);
      el.setAttribute('class', [...el.classList].filter(c => !c.startsWith('vane-fallback:')).join(' '));
    }
  });
  const without = await read();
  await page.evaluate(() => document.querySelectorAll('[data-cf-classes]').forEach(el => el.setAttribute('class', el.getAttribute('data-cf-classes')!)));
  return withThem.flatMap(({ name, values }, i) => values.flatMap((value, k) =>
    (value === without[i].values[k] ? [] : [`${name}: ${properties[k]} ${without[i].values[k]} -> ${value}`])));
}

/** The values of OWN_LOOK on the components themselves. */
const looks = (page: Page, names: readonly string[], at: number) =>
  page.evaluate(({ names, at, properties }) => Object.fromEntries(names.map((name) => {
    const cell = document.querySelector<HTMLElement>(`[data-cf="${name}"][data-cf-at="${at}"]`)!;
    const style = getComputedStyle(document.querySelector(`.${cell.dataset.cfId}`)!);
    return [name, Object.fromEntries(properties.map(p => [p, style.getPropertyValue(p)]))];
  })), { names, at, properties: Object.keys(OWN_LOOK) });

/** Which of the class names a selector of the page's stylesheets holds. */
const selectorsWith = (page: Page, classes: readonly string[]) =>
  page.evaluate((classes) => {
    const selectors: string[] = [];
    const walk = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule) selectors.push(rule.selectorText);
        if ('cssRules' in rule) walk(rule.cssRules as CSSRuleList);
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules);
    const all = selectors.join('\n');
    return classes.filter(cls => all.includes(`.${CSS.escape(cls)}`));
  }, classes);

/** The first four of each component, so that one with many does not hide the others. */
function firstOf(found: readonly string[]): readonly string[] {
  const byComponent = new Map<string, string[]>();
  for (const difference of found) {
    const component = difference.split(' [')[0];
    byComponent.set(component, [...(byComponent.get(component) ?? []), difference]);
  }
  return [...byComponent].flatMap(([component, all]) => (all.length > 4 ? [...all.slice(0, 4), `${component}: and ${all.length - 4} more`] : all));
}

type Place = 'before' | 'after';
/** Where a rule of the app wins with either stylesheet: outside any layer, or in the utilities layer after it. */
const OWN_RULES: readonly (readonly [name: string, place: Place, layer: 'utilities' | null])[] = [
  ['outside any layer, before the stylesheet', 'before', null], ['outside any layer, after it', 'after', null], ['in the utilities layer, after it', 'after', 'utilities'],
];

/** The app's own rules, as its Tailwind build writes them, before or after the stylesheets of the page. */
async function addRules(page: Page, classes: readonly AppClass[], place: Place, layer: 'utilities' | null = 'utilities') {
  const rules = classes.map(({ cls, declarations, media, state = '' }) => {
    const rule = `.${cls.replace(/[^\w-]/g, c => `\\${c}`)}${state} { ${declarations} }`;
    return media ? `@media ${media} { ${rule} }` : rule;
  });
  await page.evaluate(({ css, place }) => {
    const style = document.createElement('style');
    style.textContent = css;
    if (place === 'before') document.head.prepend(style); else document.head.append(style);
  }, { css: layer ? `@layer theme, base, components, utilities; @layer ${layer} { ${rules.join('\n')} }` : rules.join('\n'), place });
  await endAnimations(page);
}

const SCHEMES = ['light', 'dark'] as const;
const NO_DIFFERENCES = Object.fromEntries(Object.keys(STATES_OF_A_CONTROL).map(state => [state, []]));

async function openSurfaces(page: Page, testPage: string, scheme: typeof SCHEMES[number], cls: string) {
  await open(page, testPage, { classes: [cls], surfaces: true });
  await page.evaluate((scheme) => { document.documentElement.dataset.theme = scheme; }, scheme);
  await endAnimations(page);
}

const CONTROLS = ['Button default', 'Button filled', 'IconButton ghost', 'NavLink default', 'MenuItem default', 'Input default', 'Input filled'];

const BOXES = ['Button filled', 'Card default', 'Input default', 'Badge default', 'Chip default', 'PageTitle default'];

/** EVERY_VALUE, COLORS and CORNERS as the app wrote them. */
const OWN_LOOK = {
  'padding-top': '44px', 'padding-right': '44px', 'column-gap': '44px', 'font-size': '60px', 'line-height': '62px',
  'border-top-width': '8px', 'border-top-color': LIME, 'box-shadow': expect.stringContaining('rgb(0, 0, 0) 0px 25px 50px 0px'),
  width: '288px', height: '112px', 'background-color': FUCHSIA, color: LIME, 'border-top-left-radius': '32px',
};

for (const scheme of SCHEMES) {
  test(`a background of the app on a surface on a fill changes nothing for what sits in it (${scheme})`, async ({ page, testPage }) => {
    await openSurfaces(page, testPage, scheme, BACKGROUND.cls);
    await addRules(page, [BACKGROUND], 'after');
    const itsBackground = (difference: string) => difference.includes(' itself: background-color ') && difference.endsWith(`-> ${FUCHSIA}`);
    expect(await surfaceDifferences(page, itsBackground)).toEqual(NO_DIFFERENCES);

    const painted = await page.locator('[data-cf-at="1"]').evaluateAll(cells => cells.map(cell => getComputedStyle(cell.querySelector(`.${(cell as HTMLElement).dataset.cfId}`)!).backgroundColor));
    expect(new Set(painted)).toEqual(new Set([FUCHSIA]));
  });
}

for (const [look, seeThrough] of [['transparent', TRANSPARENT], ['see-through', SEE_THROUGH], ['written-out see-through', WRITTEN_OUT]] as const) {
  test(`a ${look} class on a surface on a fill is the \`transparent\` prop: what sits in it is still on the fill`, async ({ page, testPage, harnessPage }) => {
    test.skip(look !== 'transparent' && harnessPage === '/test.html', 'it has no rule there, so the surface paints its own background');
    await openSurfaces(page, testPage, 'light', seeThrough.cls);
    await addRules(page, [seeThrough], 'after');
    // the filled ones have no twin with the prop
    expect.soft(firstOf(await withoutFallbacks(page))).toEqual([]);

    // the surfaces with the class become the twins of those with the prop
    const left = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-cf]')].filter((cell) => {
      const [name, look] = cell.dataset.cf!.split(' ');
      const isTwin = ['Card', 'Row'].includes(name) && look === 'outline' && cell.dataset.cfAt === '1';
      const isBase = look === 'transparent' && cell.dataset.cfAt === '0';
      if (isTwin) cell.dataset.cf = `${name} transparent`;
      if (!isTwin && !isBase) cell.remove();
      return isTwin || isBase;
    }).length);
    expect(left).toBe(4);
    expect(await surfaceDifferences(page, difference => difference.includes(' itself: background-color '))).toEqual(NO_DIFFERENCES);
  });
}

test('a cursor of the app wins on a disabled control', async ({ page, testPage }) => {
  await open(page, testPage, { classes: [CURSOR.cls], parts: DISABLED });
  await addRules(page, [CURSOR], 'after');
  const cursors = await page.locator('[data-cf-at="1"]').evaluateAll(cells => cells.map((cell) => {
    const { cf, cfId } = (cell as HTMLElement).dataset;
    return [cf, getComputedStyle(cell.querySelector(`.${cfId}`)!).cursor];
  }));
  expect(cursors).toEqual(DISABLED.map(([name]) => [`${name} disabled`, 'grab']));
});

// wider than half the screen on one line
const SENTENCE = 'Harbour at noon, with the last ferry to the island leaving at seven in the evening and the first one back at six in the morning';

for (const [name, place, layer] of OWN_RULES) {
  test(`a popup with a width class of the app keeps its text inside (${name})`, async ({ page, testPage }) => {
    for (const width of [WIDTH, HALF_WIDTH]) {
      const style = Object.fromEntries([width.declarations.split(': ')]);
      const parts = ['Popup', 'Menu'].flatMap(part => [[part, {}], [part, { style }]] as const);
      await open(page, testPage, { classes: [width.cls], parts, text: SENTENCE });
      await addRules(page, [width], place, layer);
      const drawn = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-cf]')].map(({ dataset }) => {
        const popup = document.querySelector(`.${dataset.cfId}`)!;
        const { paddingRight, borderRightWidth } = getComputedStyle(popup);
        const box = popup.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(popup.querySelector('.vane-popup-scroll')!);
        const textEnd = Math.max(...[...text.getClientRects()].map(rect => rect.right));
        const room = box.right - parseFloat(paddingRight) - parseFloat(borderRightWidth);
        return { name: dataset.cf!, at: dataset.cfAt!, width: box.width, past: Math.max(0, Math.round(textEnd - room)) };
      }));
      const given = (look: string, at: string) => drawn.filter(cell => cell.name.endsWith(` ${look}`) && cell.at === at);
      // the same width in `style`, without the class
      const wanted = given('style', '0').map(cell => ({ width: cell.width, past: 0 }));
      expect.soft(given('', '1').map(cell => ({ width: cell.width, past: cell.past })), `${width.cls} on a Popup and a Menu`).toEqual(wanted);
      if (width === WIDTH) expect(wanted.map(cell => cell.width)).toEqual([288, 288]);
    }
  });

  test(`an icon takes the size class of the app (${name})`, async ({ page, testPage }) => {
    await open(page, testPage, { classes: [ICON_SIZE.cls], icons: true });
    await addRules(page, [ICON_SIZE], place, layer);
    const sizes = await page.locator('[data-cf-at="1"]').evaluateAll(cells => cells.map((cell) => {
      const { cf, cfId } = (cell as HTMLElement).dataset;
      const { width, height } = cell.querySelector(`.${cfId}`)!.getBoundingClientRect();
      return `${cf} ${width} x ${height}`;
    }));
    expect(sizes.length).toBeGreaterThan(10);
    expect(sizes.filter(size => !size.endsWith(' 20 x 20'))).toEqual([]);
  });
}

test.describe('with the prebuilt stylesheet', () => {
  test.skip(({ harnessPage }) => harnessPage !== '/test.html', 'an app\'s Tailwind build has a rule for the classes it finds');

  test('the classes of these tests have no rule on the page', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [] });
    expect(await selectorsWith(page, ALL.map(({ cls }) => cls))).toEqual([]);
  });

  for (const onFill of [false, true]) {
    test(`a class without a rule changes nothing ${onFill ? 'in a filled Card' : 'on the page'}`, async ({ page, testPage }) => {
      const classes = [list(...EVERY_VALUE), list(...ONE_PART), list(...ONE_WIDTH), list(...STATES), list(...COLORS)];
      await open(page, testPage, { classes, onFill });
      for (const width of [1300, 900, 600]) {
        await page.setViewportSize({ width, height: 900 });
        expect({ width, found: firstOf(await differences(page)) }).toEqual({ width, found: [] });
        const corners = await differences(page, CORNER_LOOK);
        expect({ width, corners: firstOf(corners) }).toEqual({ width, corners: [] });
      }
      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      await endAnimations(page);
      expect({ dark: firstOf(await differences(page)) }).toEqual({ dark: [] });
    });
  }

  test('a corner class without a rule leaves the radius and the shape of the corners', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [CORNERS.cls] });
    expect(firstOf(await differences(page, [...CORNER_LOOK, ...SLIDE]))).toEqual([]);
  });

  test('a class without a rule changes nothing on a disabled control or a cut text', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...OF_A_PART)], parts: [...DISABLED, ...CUT] });
    expect(firstOf(await differences(page, [...LOOK, ...CUTTING]))).toEqual([]);
  });

  test('a size class without a rule changes nothing on an icon', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [ICON_SIZE.cls], icons: true });
    expect(firstOf(await differences(page))).toEqual([]);
  });

  test('a class without a rule changes nothing on an open dialog or popup', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...EVERY_VALUE, ...COLORS), list(...ONE_WIDTH, ...STATES)], floating: true });
    for (const width of [1300, 900, 600]) {
      await page.setViewportSize({ width, height: 900 });
      // Popup.tsx takes a width class for a width of the popup's own, which its content then wraps to, rule or not
      const found = (await differences(page, [...LOOK, ...CORNER_LOOK])).filter(difference => !difference.includes(' .vane-popup-scroll: min-width '));
      expect({ width, found: firstOf(found) }).toEqual({ width, found: [] });
    }
  });

  test('a background class without a rule leaves the text on a fill readable', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [BACKGROUND.cls], onFill: true });
    const { violations } = await new AxeBuilder({ page }).include('[data-testid="cf-fill"]').withRules(['color-contrast']).analyze();
    const failing = await page.evaluate(targets => targets.map((target) => {
      const cell = document.querySelector(target)!.closest<HTMLElement>('[data-cf]')!;
      return { name: cell.dataset.cf!, at: cell.dataset.cfAt! };
    }), violations.flatMap(v => v.nodes.map(node => String(node.target[0]))));
    const bare = failing.filter(({ at }) => at === '0').map(({ name }) => name);
    const unreadable = failing.filter(({ name, at }) => at === '1' && !bare.includes(name)).map(({ name }) => name);
    expect([...new Set(unreadable)]).toEqual([]);
  });

  for (const [scheme, { cls }] of [['light', BACKGROUND], ['dark', SEE_THROUGH]] as const) {
    test(`a surface on a fill, and what sits in it, look the same with a background class without a rule (${scheme})`, async ({ page, testPage }) => {
      await openSurfaces(page, testPage, scheme, cls);
      expect(await surfaceDifferences(page)).toEqual(NO_DIFFERENCES);
    });
  }

  test('an extra class of a ThemeProvider without a rule changes nothing', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...EVERY_VALUE), list(...ONE_WIDTH), list(...COLORS)], via: 'extraClasses' });
    for (const width of [1300, 900, 600]) {
      await page.setViewportSize({ width, height: 900 });
      expect({ width, found: firstOf(await differences(page)) }).toEqual({ width, found: [] });
    }
  });

  test('a state class without a rule changes nothing on a focused, hovered or pressed control', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...STATES)] });
    for (const name of CONTROLS) expect({ name, ...await looksOf(page, name, 1) }).toEqual({ name, ...await looksOf(page, name, 0) });
  });

  for (const place of ['before', 'after'] as const) {
    test(`the rules of the app win when they load ${place} the stylesheet`, async ({ page, testPage }) => {
      await open(page, testPage, { classes: [list(...EVERY_VALUE, ...COLORS, CORNERS), list(...ONE_WIDTH), list(...STATES)] });
      await addRules(page, ALL, place);
      for (const [name, look] of Object.entries(await looks(page, BOXES, 1))) expect({ name, ...look }).toEqual({ name, ...OWN_LOOK });

      for (const name of CONTROLS) {
        const { focused, hovered, pressed } = await looksOf(page, name, 3);
        // a field draws its focus as a shadow
        if (!name.startsWith('Input')) expect({ name, ...focused }).toMatchObject({ name, 'outline-color': LIME });
        expect({ name, ...hovered }).toMatchObject({ name, 'background-color': FUCHSIA, color: LIME });
        expect({ name, ...pressed }).toMatchObject({ name, 'background-color': FUCHSIA });
      }

      await page.setViewportSize({ width: 900, height: 900 });
      for (const [name, look] of Object.entries(await looks(page, ['Section default', 'Card default', 'Alert default'], 2))) {
        expect({ name, ...look }).toMatchObject({ name, 'padding-top': '36px', 'padding-right': '36px', 'column-gap': '36px' });
      }
      expect((await looks(page, ['PageTitle default'], 2))['PageTitle default']).toMatchObject({ 'font-size': '37px' });
    });
  }

  test('next to the rules of the app a fallback class changes nothing', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...EVERY_VALUE, ...COLORS), list(...ONE_WIDTH, ...STATES), list(CORNERS, SIDES, START, COLUMN_GAP, LINE_HEIGHT)] });
    await addRules(page, ALL, 'after');
    // what is inside follows the corners and the border of the theme: no selector tells whether the app's class has a rule
    const followsTheTheme = (found: string) => /^(SegmentedControl(Item)? \w+ \[3\]|Card with an image \w+ \[\d\]: border-[a-z-]+-radius)/.test(found);
    for (const width of [1300, 900]) {
      await page.setViewportSize({ width, height: 900 });
      const found = (await withoutFallbacks(page)).filter(difference => !followsTheTheme(difference));
      expect({ width, found: firstOf(found) }).toEqual({ width, found: [] });
    }

    await open(page, testPage, { classes: [list(...EVERY_VALUE, ...COLORS), list(...ONE_WIDTH, ...STATES)], floating: true });
    await addRules(page, ALL, 'after');
    // a Menu's items follow the theme's corners and padding, and the scroll box keeps its 4px of room for a focus ring
    const ofTheScrollBox = /^vane-popup: (border-[a-z-]+-radius|padding-[a-z]+|width|height) /;
    expect(firstOf((await withoutFallbacks(page)).filter(difference => !ofTheScrollBox.test(difference)))).toEqual([]);
  });
});

test.describe('with an app\'s own Tailwind build', () => {
  test.skip(({ harnessPage }) => harnessPage !== '/test-tailwind.html', 'the prebuilt stylesheet holds the fallback rules');

  test('a fallback class paints nothing, and the theme keeps the classes that still count', async ({ page, testPage }) => {
    await open(page, testPage, { classes: [list(...ONE_WIDTH), list(...STATES), list(...EVERY_VALUE, ...COLORS)] });
    const fallbacks = await page.locator('[class*="vane-fallback:"]').evaluateAll(els => [...new Set(els.flatMap(el => [...el.classList]))].filter(cls => cls.startsWith('vane-fallback:')));
    // a surface on a fill is told by it, whatever background the app gives it
    const surface = at('vane-fallback', utility('bg', '(--bg-color)'));
    expect(fallbacks).toContain(surface);
    expect((await selectorsWith(page, fallbacks)).filter(cls => cls !== surface)).toEqual([]);
    expect(firstOf(await withoutFallbacks(page))).toEqual([]);

    // from 1024px on a `max-tablet:` class is off, and so is a state class at rest
    const atRest = (await differences(page)).filter(found => !found.includes('[3]'));
    expect(firstOf(atRest)).toEqual([]);

    // a Menu rounds its items by the padding and the border its own classes give it
    await open(page, testPage, { classes: [list(...EVERY_VALUE)], floating: true });
    expect(firstOf(await withoutFallbacks(page))).toEqual([]);

    await open(page, testPage, { classes: [list(...OF_A_PART)], parts: [...DISABLED, ...CUT] });
    await addRules(page, OF_A_PART, 'after');
    expect(firstOf(await withoutFallbacks(page))).toEqual([]);
  });
});
