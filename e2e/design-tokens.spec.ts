import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { test, expect, getStyle, type Page } from './base';

// The fixture sections this spec reads (see `sections` in ./base).
test.use({ sections: ['DesignTokenFixtures'] });

// Design tokens a page can read: role colors (C1), motion (C3) and elevation (C4).
//
// Each token names what a component already paints, so a page that builds its own surface, text or
// chart from the token matches the components next to it. A token is read where a page would read
// it (a probe element in the region, `background-color: var(--color-surface)`), and compared with
// what the component in the same region paints, in four places: the light page, the dark page, a
// dark subtree in a light page and a light subtree in a dark page (fixtures/design-token-fixtures.tsx).
// The tokens are additive: overriding one restyles no component, and an app's own value of one of
// these names wins over the library's (the block "an app's own value of a token wins"). Two motion
// names are older than the rest and read by the components, --transition-duration and
// --transition-timing: they are not page tokens, and an app's value of them times the components
// exactly where it did in 1.14.0 (the last block of this file).

type Region = 'page' | 'dark' | 'light';
interface Context { label: string; pageTheme?: 'dark'; region: Region; scheme: 'light' | 'dark' }

const CONTEXTS: Context[] = [
  { label: 'on the light page', region: 'page', scheme: 'light' },
  { label: 'in a dark subtree of a light page', region: 'dark', scheme: 'dark' },
  { label: 'on the dark page', pageTheme: 'dark', region: 'page', scheme: 'dark' },
  { label: 'in a light subtree of a dark page', pageTheme: 'dark', region: 'light', scheme: 'light' },
];

/** Opens the harness, sets `<html data-theme>` and the root seed when asked, and finishes the
 *  color transitions that starts. */
async function open(page: Page, testPage: string, pageTheme?: 'dark', seedAccent?: string) {
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="design-tokens-section"]');
  await page.evaluate(({ pageTheme, seedAccent }) => {
    if (pageTheme) document.documentElement.dataset.theme = pageTheme;
    if (seedAccent) document.documentElement.style.setProperty('--seed-accent', seedAccent);
    document.getAnimations().forEach(a => a.finish());
  }, { pageTheme, seedAccent });
}

/** A token as a page reads it inside `region`: its declared value and what a property set to it computes to. */
async function readToken(page: Page, region: Region, token: string, property = 'background-color') {
  return page.evaluate(({ region, token, property }) => {
    const host = document.querySelector(`[data-testid="tok-${region}"]`)!;
    const probe = document.createElement('div');
    probe.style.setProperty(property, `var(${token})`);
    host.appendChild(probe);
    const value = getComputedStyle(probe).getPropertyValue(property);
    const declared = getComputedStyle(probe).getPropertyValue(token).trim();
    probe.remove();
    return { declared, value };
  }, { region, token, property });
}

/** sRGB bytes of any CSS color the page can parse (oklch, rgb, color-mix results). */
async function toRgba(page: Page, colors: string[]): Promise<number[][]> {
  return page.evaluate((colors) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    return colors.map(color => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    });
  }, colors);
}

/** Two colors the eye cannot tell apart: every sRGB channel within 1 of the other. */
async function expectSameColor(page: Page, actual: string, expected: string, what: string) {
  const [a, b] = await toRgba(page, [actual, expected]);
  const off = Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  expect(off, `${what}: token ${actual} (${a}) against ${expected} (${b})`).toBeLessThanOrEqual(1);
}

/** The first series of @vaneui/charts under the seed of `region`: the seed's hue and chroma at a
 *  lightness that reads on the region's scheme (at most 0.6 on light, at least 0.62 on dark). */
async function seededChart1(page: Page, region: Region) {
  return page.evaluate((region) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'light-dark(oklch(from var(--seed-accent) min(l, 0.6) c h), oklch(from var(--seed-accent) max(l, 0.62) c h))';
    document.querySelector(`[data-testid="tok-${region}"]`)!.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, region);
}

/** The layers of a box-shadow that paint something (a transparent 0px layer paints nothing). */
const paintedLayers = (shadow: string) =>
  shadow === 'none' ? [] : shadow.split(/,(?![^(]*\))/).map(l => l.trim()).filter(l => !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(l));

/** The color of an element, of its `::placeholder`, or of the element after it (the check mark). */
async function painted(page: Page, testId: string, property: string, part?: 'placeholder' | 'next') {
  return page.locator(`[data-testid="${testId}"]`).evaluate((el, { property, part }) => {
    el.getAnimations({ subtree: true }).forEach(a => a.finish());
    if (part === 'placeholder') return getComputedStyle(el, '::placeholder').getPropertyValue(property);
    const target = part === 'next' ? el.nextElementSibling! : el;
    return getComputedStyle(target).getPropertyValue(property);
  }, { property, part });
}

// What each role token names: the component that paints it, the part and the property.
const ROLE_TOKENS: { token: string; el: string; property: string; part?: 'placeholder' | 'next'; what: string }[] = [
  { token: '--color-surface', el: 'section', property: 'background-color', what: 'a primary Section (the page surface)' },
  { token: '--color-surface-raised', el: 'card', property: 'background-color', what: 'a primary Card' },
  { token: '--color-ink', el: 'ink', property: 'color', what: 'primary Text' },
  { token: '--color-ink-secondary', el: 'ink-secondary', property: 'color', what: 'secondary Text' },
  { token: '--color-ink-tertiary', el: 'ink-tertiary', property: 'color', what: 'tertiary Text' },
  { token: '--color-ink-placeholder', el: 'input', property: 'color', part: 'placeholder', what: "an Input's placeholder" },
  { token: '--color-line', el: 'divider', property: 'background-color', what: 'a Divider' },
  { token: '--color-line-strong', el: 'checkbox-off', property: 'border-top-color', what: "an unchecked Checkbox's edge" },
  { token: '--color-line-strong', el: 'radio-off', property: 'border-top-color', what: "an unchecked Radio's edge" },
  { token: '--color-line-strong', el: 'switch-off', property: 'border-top-color', what: "an outline Switch's edge when off" },
  { token: '--color-selected', el: 'checkbox-on', property: 'background-color', what: "a checked Checkbox's box" },
  { token: '--color-on-selected', el: 'checkbox-on', property: 'color', part: 'next', what: "a checked Checkbox's mark" },
];

// The chart palette of @vaneui/charts (`--vane-chart-1` to `8`), light and dark side, as tokens.css
// gives it: the light side in its first @theme block, the dark side in the scheme pair. Read here,
// not copied, so the check is that the page tokens are the palette, whatever its colors.
const tokensCss = readFileSync(fileURLToPath(new URL('../src/components/css/tokens.css', import.meta.url)), 'utf8');
const chartSide = (n: number, scheme: 'light' | 'dark') => {
  if (scheme === 'light') return tokensCss.match(new RegExp(`^\\s*--vane-chart-${n}:\\s*([^;]+);`, 'm'))?.[1].trim() ?? '';
  const pair = tokensCss.match(new RegExp(`^\\s*--vane-chart-${n}:\\s*light-dark\\((.+),\\s*(.+)\\);`, 'm'));
  return pair?.[2].trim() ?? '';
};
const CHART_PALETTE: Record<'light' | 'dark', string[]> = {
  light: [1, 2, 3, 4, 5, 6, 7, 8].map(n => chartSide(n, 'light')),
  dark: [1, 2, 3, 4, 5, 6, 7, 8].map(n => chartSide(n, 'dark')),
};

// The overlays: which token names the surface and the shadow each paints at its default size.
const OVERLAYS = [
  { name: 'Popup', trigger: 'popup-trigger', el: 'popup', shadow: '--shadow-overlay' },
  { name: 'Menu dropdown', trigger: 'menu-trigger', el: 'menu', shadow: '--shadow-overlay' },
  { name: 'Modal', trigger: 'modal-trigger', el: 'modal', shadow: '--shadow-dialog' },
] as const;

async function openOverlay(page: Page, region: Region, trigger: string, el: string) {
  await page.locator(`[data-testid="tok-${region}-${trigger}"]`).click();
  const overlay = page.locator(`[data-testid="tok-${region}-${el}"]`);
  await expect(overlay).toBeVisible();
  await overlay.evaluate(node => node.getAnimations({ subtree: true }).forEach(a => a.finish()));
  return overlay;
}

async function closeOverlay(page: Page, region: Region, el: string) {
  await page.keyboard.press('Escape');
  await expect(page.locator(`[data-testid="tok-${region}-${el}"]`)).toHaveCount(0);
}

test.describe('role tokens name what the components paint', () => {
  for (const ctx of CONTEXTS) {
    test(`surface, ink, line and selected tokens ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      for (const role of ROLE_TOKENS) {
        const token = await readToken(page, ctx.region, role.token);
        expect(token.declared, `${role.token} is declared ${ctx.label}`).not.toBe('');
        const actual = await painted(page, `tok-${ctx.region}-${role.el}`, role.property, role.part);
        await expectSameColor(page, token.value, actual, `${role.token} is the color of ${role.what} ${ctx.label}`);
      }
    });

    test(`--color-surface-overlay is the surface of a Popup, a Menu and a Modal ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      const token = await readToken(page, ctx.region, '--color-surface-overlay');
      expect(token.declared, `--color-surface-overlay is declared ${ctx.label}`).not.toBe('');
      for (const overlay of OVERLAYS) {
        const el = await openOverlay(page, ctx.region, overlay.trigger, overlay.el);
        await expectSameColor(page, token.value, await getStyle(el, 'background-color'), `--color-surface-overlay is the surface of a ${overlay.name} ${ctx.label}`);
        await closeOverlay(page, ctx.region, overlay.el);
      }
    });

    test(`--color-chart-1 to 8 are the chart palette ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      for (let i = 1; i <= 8; i++) {
        const token = await readToken(page, ctx.region, `--color-chart-${i}`);
        expect(token.declared, `--color-chart-${i} is declared ${ctx.label}`).not.toBe('');
        await expectSameColor(page, token.value, CHART_PALETTE[ctx.scheme][i - 1], `--color-chart-${i} ${ctx.label} (${ctx.scheme} side of the palette)`);
      }
    });
  }

  for (const pageTheme of [undefined, 'dark'] as const) {
    const label = pageTheme ? 'the dark page' : 'the light page';
    test(`--color-selected, --color-on-selected and --color-chart-1 follow --seed-accent set on :root, on ${label}`, async ({ page, testPage }) => {
      await open(page, testPage, pageTheme, '#7c3aed');
      const selected = await readToken(page, 'page', '--color-selected');
      const box = await painted(page, 'tok-page-checkbox-on', 'background-color');
      await expectSameColor(page, selected.value, box, `--color-selected is the seeded checked box on ${label}`);
      const onSelected = await readToken(page, 'page', '--color-on-selected');
      const mark = await painted(page, 'tok-page-checkbox-on', 'color', 'next');
      await expectSameColor(page, onSelected.value, mark, `--color-on-selected is the seeded check mark on ${label}`);
      // the charts derive their first series from the seed, held to a lightness that reads on the page
      const chart = await readToken(page, 'page', '--color-chart-1');
      const seededChart = await page.evaluate(() => {
        // the first series of @vaneui/charts under a seed: the seed's hue and chroma at a lightness
        // that reads on the page (at most 0.6 on light, at least 0.62 on dark)
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'light-dark(oklch(from var(--seed-accent) min(l, 0.6) c h), oklch(from var(--seed-accent) max(l, 0.62) c h))';
        document.querySelector('[data-testid="tok-page"]')!.appendChild(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return value;
      });
      expect(chart.declared, '--color-chart-1 is declared').not.toBe('');
      await expectSameColor(page, chart.value, seededChart, `--color-chart-1 follows the seed on ${label}`);
      // and the unseeded default is not what the seed gave (the seed really reached the token)
      const [seeded, unseeded] = await toRgba(page, [chart.value, pageTheme ? CHART_PALETTE.dark[0] : CHART_PALETTE.light[0]]);
      expect(seeded).not.toEqual(unseeded);
    });
  }

  // A seed set on a data-theme element that is not the root (a dark island with its own accent)
  // reaches the selected colors and the first chart series read inside it, and stays inside it.
  for (const ctx of [
    { label: 'a dark subtree of a light page', pageTheme: undefined, region: 'dark' as const, scheme: 'dark' as const },
    { label: 'a light subtree of a dark page', pageTheme: 'dark' as const, region: 'light' as const, scheme: 'light' as const },
  ]) {
    test(`--color-selected, --color-on-selected and --color-chart-1 follow --seed-accent set on ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      await page.evaluate((region) => {
        (document.querySelector(`[data-testid="tok-${region}"]`) as HTMLElement).style.setProperty('--seed-accent', '#0d9488');
        document.getAnimations().forEach(a => a.finish());
      }, ctx.region);
      const selected = await readToken(page, ctx.region, '--color-selected');
      const box = await painted(page, `tok-${ctx.region}-checkbox-on`, 'background-color');
      await expectSameColor(page, selected.value, box, `--color-selected is the seeded checked box in ${ctx.label}`);
      await expectSameColor(page, box, '#0d9488', `the checked box in ${ctx.label} is the seed`);
      const onSelected = await readToken(page, ctx.region, '--color-on-selected');
      const mark = await painted(page, `tok-${ctx.region}-checkbox-on`, 'color', 'next');
      await expectSameColor(page, onSelected.value, mark, `--color-on-selected is the seeded check mark in ${ctx.label}`);
      const chart = await readToken(page, ctx.region, '--color-chart-1');
      expect(chart.declared, '--color-chart-1 is declared').not.toBe('');
      await expectSameColor(page, chart.value, await seededChart1(page, ctx.region), `--color-chart-1 follows the seed in ${ctx.label}`);
      const [seeded, unseeded] = await toRgba(page, [chart.value, CHART_PALETTE[ctx.scheme][0]]);
      expect(seeded, `--color-chart-1 in ${ctx.label} is not the unseeded palette color`).not.toEqual(unseeded);
      // the page around the island keeps the palette: the seed reaches no further than its element
      const outside = await readToken(page, 'page', '--color-chart-1');
      await expectSameColor(page, outside.value, CHART_PALETTE[ctx.pageTheme ?? 'light'][0], `--color-chart-1 outside ${ctx.label}`);
    });
  }

  test('--color-ink-secondary is the secondary text color under prefers-contrast: more', async ({ page, testPage }) => {
    await page.emulateMedia({ contrast: 'more' });
    for (const pageTheme of [undefined, 'dark'] as const) {
      await open(page, testPage, pageTheme);
      for (const region of (pageTheme ? ['page', 'light'] : ['page', 'dark']) as Region[]) {
        const token = await readToken(page, region, '--color-ink-secondary');
        expect(token.declared).not.toBe('');
        const text = await painted(page, `tok-${region}-ink-secondary`, 'color');
        await expectSameColor(page, token.value, text, `--color-ink-secondary under more contrast, region ${region}, ${pageTheme ?? 'light'} page`);
      }
    }
  });

  test('overriding every role token restyles no component', async ({ page, testPage }) => {
    // The role tokens describe the components; the components do not read them. A page that sets
    // one for its own surfaces must not recolor a Card, a field or a toggle.
    await open(page, testPage);
    const snapshot = () => page.evaluate(() => {
      const els = Array.from(document.querySelectorAll('[data-testid="design-tokens-section"] *'))
        .filter(el => !el.closest('[data-testid$="-tw"]'));
      return els.map(el => {
        const s = getComputedStyle(el);
        return [s.color, s.backgroundColor, s.borderTopColor, s.boxShadow, s.outlineColor].join('|');
      });
    });
    const before = await snapshot();
    await page.addStyleTag({
      content: `:root, [data-theme] {
        --color-surface: red !important; --color-surface-raised: red !important; --color-surface-overlay: red !important;
        --color-ink: red !important; --color-ink-secondary: red !important; --color-ink-tertiary: red !important;
        --color-ink-placeholder: red !important; --color-line: red !important; --color-line-strong: red !important;
        --color-selected: red !important; --color-on-selected: red !important;
        --shadow-raised: 0 0 0 9px red !important; --shadow-overlay: 0 0 0 9px red !important; --shadow-dialog: 0 0 0 9px red !important;
      }`,
    });
    const after = await snapshot();
    expect(after.filter((s, i) => s !== before[i])).toEqual([]);
  });
});

test.describe('role tokens as Tailwind utilities', () => {
  test('bg-surface-raised, text-ink-secondary, border-line and bg-chart-3 paint the tokens', async ({ page, testPage }, testInfo) => {
    // A consumer's own Tailwind build generates these from the tokens; the prebuilt stylesheet
    // carries only what the components use, so the check runs in the Tailwind pipelines.
    test.skip(testInfo.project.name === 'prebuilt', 'the prebuilt stylesheet has no utilities the components do not use');
    for (const ctx of CONTEXTS) {
      await open(page, testPage, ctx.pageTheme);
      const box = `tok-${ctx.region}-tw-box`;
      const checks = [
        { token: '--color-surface-raised', actual: await painted(page, box, 'background-color'), what: 'bg-surface-raised' },
        { token: '--color-ink-secondary', actual: await painted(page, box, 'color'), what: 'text-ink-secondary' },
        { token: '--color-line', actual: await painted(page, box, 'border-top-color'), what: 'border-line' },
        { token: '--color-chart-3', actual: await painted(page, `tok-${ctx.region}-tw-chart`, 'background-color'), what: 'bg-chart-3' },
      ];
      for (const check of checks) {
        const token = await readToken(page, ctx.region, check.token);
        expect(token.declared, `${check.token} is declared ${ctx.label}`).not.toBe('');
        await expectSameColor(page, check.actual, token.value, `${check.what} ${ctx.label}`);
      }
    }
  });
});

test.describe('motion tokens', () => {
  // A page animates its own elements with the library's timing: a slow step for larger moves, and
  // an enter and an exit curve. The existing duration and curve keep their values.
  test('the durations and curves exist with their values in this build', async ({ page, testPage }) => {
    await open(page, testPage);
    const read = (token: string, property: string) => page.evaluate(({ token, property }) => {
      const probe = document.createElement('div');
      probe.style.setProperty('transition-property', 'opacity');
      probe.style.setProperty(property, `var(${token})`);
      document.body.appendChild(probe);
      const value = getComputedStyle(probe).getPropertyValue(property);
      const declared = getComputedStyle(probe).getPropertyValue(token).trim();
      probe.remove();
      return { value, declared };
    }, { token, property });
    const expected: [string, string, string][] = [
      ['--transition-duration-fast', 'transition-duration', '0.1s'],
      ['--transition-duration', 'transition-duration', '0.2s'],
      ['--transition-duration-slow', 'transition-duration', '0.3s'],
      ['--transition-timing', 'transition-timing-function', 'cubic-bezier(0.215, 0.61, 0.355, 1)'],
      ['--transition-timing-enter', 'transition-timing-function', 'cubic-bezier(0.215, 0.61, 0.355, 1)'],
      ['--transition-timing-exit', 'transition-timing-function', 'cubic-bezier(0.4, 0, 1, 1)'],
    ];
    const found = [];
    for (const [token, property] of expected) found.push([token, property, (await read(token, property)).value]);
    expect(found).toEqual(expected);
  });

  // A 250ms duration is in @theme from before the motion set and nothing reads it. It is not part
  // of the set: the stylesheet declares it only where a class reads it (a consumer's utility class
  // for it, through Tailwind's theme layer), as before the set existed, when neither stylesheet
  // emitted it. Neither its name nor its class is written out whole in this file, only put
  // together below: the Tailwind builds (ui.css, and these pages' own build) scan the repository,
  // and declare a theme variable whose name, or whose utility class, they find in a file.
  const OLD_DURATION = ['--transition-duration', 'regular'].join('-');
  test('the 250ms duration from before the set is declared only where something reads it', async ({ page, testPage }) => {
    await open(page, testPage);
    const found = await page.evaluate((name) => {
      const declared: string[] = [];
      const readers: string[] = [];
      const walk = (rules: CSSRuleList, layer: string | null) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSLayerBlockRule) { walk(rule.cssRules, layer ? `${layer}.${rule.name}` : rule.name); continue; }
          if (rule instanceof CSSStyleRule) {
            if (rule.style.getPropertyValue(name) !== '') declared.push(`${layer ?? 'no layer'}: ${rule.selectorText}`);
            if (rule.cssText.includes(`var(${name}`)) readers.push(rule.selectorText);
          }
          if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules, layer);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, null);
      return { declared, readers };
    }, OLD_DURATION);
    // outside the theme layer never; in it, only while a class reads it
    expect(found.declared.filter(at => !at.startsWith('theme:') || found.readers.length === 0)).toEqual([]);
  });

  test('a Button keeps its 200ms transition on the current curve', async ({ page, testPage }) => {
    await open(page, testPage);
    const button = page.locator('[data-testid="tok-page-popup-trigger"]');
    expect(await getStyle(button, 'transition-duration')).toBe('0.2s');
    expect(await getStyle(button, 'transition-timing-function')).toBe('cubic-bezier(0.215, 0.61, 0.355, 1)');
  });

  test('a Modal enters in 200ms on the current curve', async ({ page, testPage }) => {
    await open(page, testPage);
    // record the content's animation while it enters (data-state="entering")
    await page.evaluate(() => {
      const w = window as unknown as { __enter?: string[] };
      const observer = new MutationObserver(() => {
        const el = document.querySelector('[data-testid="tok-page-modal"][data-state="entering"]');
        if (el && !w.__enter) {
          const s = getComputedStyle(el);
          w.__enter = [s.animationName, s.animationDuration, s.animationTimingFunction];
          observer.disconnect();
        }
      });
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
    });
    await page.locator('[data-testid="tok-page-modal-trigger"]').click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __enter?: string[] }).__enter ?? null))
      .toEqual(['vane-scale-in', '0.2s', 'cubic-bezier(0.215, 0.61, 0.355, 1)']);
  });
});

test.describe('elevation tokens are the shadows the components paint', () => {
  const read = (page: Page, region: Region, token: string) => readToken(page, region, token, 'box-shadow');

  for (const ctx of CONTEXTS) {
    test(`--shadow-raised, --shadow-overlay and --shadow-dialog ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      const raised = await read(page, ctx.region, '--shadow-raised');
      expect(raised.declared, `--shadow-raised is declared ${ctx.label}`).not.toBe('');
      const card = await painted(page, `tok-${ctx.region}-card-shadow`, 'box-shadow');
      expect(paintedLayers(raised.value), `--shadow-raised is the shadow of <Card shadow> ${ctx.label}`).toEqual(paintedLayers(card));
      expect(paintedLayers(card).length).toBeGreaterThan(0);

      for (const overlay of OVERLAYS) {
        const token = await read(page, ctx.region, overlay.shadow);
        expect(token.declared, `${overlay.shadow} is declared ${ctx.label}`).not.toBe('');
        const el = await openOverlay(page, ctx.region, overlay.trigger, overlay.el);
        const shadow = await getStyle(el, 'box-shadow');
        expect(paintedLayers(token.value), `${overlay.shadow} is the shadow of a ${overlay.name} ${ctx.label}`).toEqual(paintedLayers(shadow));
        await closeOverlay(page, ctx.region, overlay.el);
      }
    });

    // A <Card shadow> keeps the md layout shadow at its default size, with the scheme's alphas
    // (0.1 and 0.06 light, 0.4 and 0.25 dark). The floating surfaces sit higher: a Popup and a Menu
    // dropdown paint a deeper shadow than the Card, and a Modal a deeper one than both (offset and
    // blur, elevation.spec.ts checks every size).
    test(`a <Card shadow> paints the md layout shadow and the overlays paint deeper ones ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      const [a, b] = ctx.scheme === 'light' ? ['0.1', '0.06'] : ['0.4', '0.25'];
      const md = [`rgba(0, 0, 0, ${a}) 0px 6px 12px -3px`, `rgba(0, 0, 0, ${b}) 0px 2px 4px -1px`];
      expect(paintedLayers(await painted(page, `tok-${ctx.region}-card-shadow`, 'box-shadow')), '<Card shadow>').toEqual(md);
      const depth = (shadow: string) => {
        const nums = paintedLayers(shadow).map(l => l.replace(/^(rgba?|oklch)\([^)]*\)\s*/, '').split(/\s+/).map(parseFloat));
        return { offsetY: Math.max(0, ...nums.map(n => n[1])), blur: Math.max(0, ...nums.map(n => n[2])) };
      };
      const levels: Record<string, { offsetY: number; blur: number }> = { Card: depth(md.join(', ')) };
      for (const overlay of OVERLAYS) {
        const el = await openOverlay(page, ctx.region, overlay.trigger, overlay.el);
        levels[overlay.name] = depth(await getStyle(el, 'box-shadow'));
        await closeOverlay(page, ctx.region, overlay.el);
      }
      const above = (top: string, under: string) => levels[top].offsetY > levels[under].offsetY && levels[top].blur > levels[under].blur;
      expect({ popup: above('Popup', 'Card'), menu: above('Menu dropdown', 'Card'), modal: above('Modal', 'Popup') }, JSON.stringify(levels))
        .toEqual({ popup: true, menu: true, modal: true });
    });
  }
});

// ── An app's own value of a token wins ───────────────────────────────────────────────────────
//
// The names above are common ones, and an app may already declare one for its own elements, from
// before the library had it. That value stays the app's: the library declares these names for a
// page that has none of its own, and an app's declaration wins over it wherever the app makes it.
// Two forms are checked, each in the `theme` cascade layer and outside any layer:
//
// - A Tailwind v4 app's `@theme { --color-surface: ... }` is emitted as `@layer theme { :root,
//   :host { ... } }`. Its value is the one read at the root of the page: on a page without
//   data-theme, under `<html data-theme="dark">`, and under `<html data-theme="system">` while the
//   system prefers light and while it prefers dark.
// - An app that sets a scheme's colors the way the docs show it declares them on `:root[data-theme],
//   [data-theme]:not(:root)` as well (and the light value on `:root`). Its value is the one read
//   inside a data-theme="dark" and a data-theme="light" subtree.
//
// In a Tailwind app's own build the app's @theme is not a rule of its own: the build merges it
// into the `:root, :host` rule it writes at the start of the theme layer, ahead of the library's
// rules. The Tailwind project checks that form too, by writing the app's values into that rule.
//
// --color-chart-1 is checked with and without --seed-accent: a seed derives the library's first
// series, not the app's. The app's CSS is a <style> added after the library's stylesheet; with
// `@layer theme` it joins the page's theme layer, which the library's stylesheet names first.
// (A <style> is the place an app's own stylesheet takes: after the library's, as the docs say.)

/** Every token the library declares for a page's own elements, the property a page reads it
 *  with, and a value an app could give it: two sets (0 and 1), none of them the library's. The
 *  motion tokens here are the four new names; --transition-duration and --transition-timing, which
 *  the components read since before the set existed, keep the place 1.14.0 gave them (the last
 *  block of this file), so an app's value of them does not win everywhere the new names' does. */
const APP_TOKENS: { token: string; property: string; value: (set: 0 | 1) => string }[] = [
  ...[
    '--color-surface', '--color-surface-raised', '--color-surface-overlay',
    '--color-ink', '--color-ink-secondary', '--color-ink-tertiary', '--color-ink-placeholder',
    '--color-line', '--color-line-strong', '--color-selected', '--color-on-selected',
    ...Array.from({ length: 8 }, (_, i) => `--color-chart-${i + 1}`),
  ].map((token, i) => ({ token, property: 'background-color', value: (set: 0 | 1) => `rgb(${set ? 201 : 101}, ${i + 1}, ${3 * i + 7})` })),
  ...['--shadow-raised', '--shadow-overlay', '--shadow-dialog']
    .map((token, i) => ({ token, property: 'box-shadow', value: (set: 0 | 1) => `rgb(${set ? 202 : 102}, ${i + 1}, 9) 0px 0px 0px ${i + 3}px` })),
  ...['--transition-duration-fast', '--transition-duration-slow']
    .map((token, i) => ({ token, property: 'transition-duration', value: (set: 0 | 1) => `${(set ? 1900 : 900) + i}ms` })),
  ...['--transition-timing-enter', '--transition-timing-exit']
    .map((token, i) => ({ token, property: 'transition-timing-function', value: (set: 0 | 1) => `cubic-bezier(0.${set ? 2 : 1}${i + 1}, 0.5, 0.6, 0.7)` })),
];

/** The selectors of a Tailwind app's `@theme`, and of the scheme rule the docs show an app. */
const APP_ROOT = ':root, :host';
const APP_SCHEME = ':root[data-theme], [data-theme]:not(:root)';

type AppLayer = 'theme' | null;
const LAYERS: { layer: AppLayer; label: string }[] = [
  { layer: 'theme', label: 'in the theme layer' },
  { layer: null, label: 'outside any layer' },
];

/** The app's stylesheet: one rule per entry, each declaring `tokens` with the values of its set. */
function appCss(rules: { selector: string; set: 0 | 1 }[], layer: AppLayer, tokens = APP_TOKENS) {
  const body = rules.map(({ selector, set }) =>
    `${selector} {\n${tokens.map(t => `  ${t.token}: ${t.value(set)};`).join('\n')}\n}`).join('\n');
  return layer ? `@layer ${layer} {\n${body}\n}` : body;
}

/** Adds the app's stylesheet after the library's. A layered one must join the layer the library's
 *  stylesheet named first (the cascade orders layers by where they are first named). */
async function addAppCss(page: Page, css: string, layer: AppLayer) {
  await page.addStyleTag({ content: css });
  if (layer) {
    const firstNamedBy = await page.evaluate((layer) => {
      const names = (rules: CSSRuleList): boolean => Array.from(rules).some(rule =>
        (rule instanceof CSSLayerStatementRule && rule.nameList.includes(layer))
        || (rule instanceof CSSLayerBlockRule && rule.name === layer));
      const sheets = Array.from(document.styleSheets);
      return { first: sheets.findIndex(s => names(s.cssRules)), app: sheets.length - 1 };
    }, layer);
    expect(firstNamedBy.first, `the library's stylesheet names the ${layer} layer before the app's`).toBeGreaterThan(-1);
    expect(firstNamedBy.first).toBeLessThan(firstNamedBy.app);
  }
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
}

/** Writes the app's values (`[token, value]` pairs) into the rule a Tailwind build writes `@theme`
 *  into: the first `:root, :host` rule of the theme layer of the page's stylesheet, where the build
 *  merges an app's theme variables with the library's. */
async function mergeIntoBuildTheme(page: Page, tokens: (readonly [string, string])[]) {
  const rule = await page.evaluate((tokens) => {
    const find = (rules: CSSRuleList, inTheme: boolean): CSSStyleRule | null => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSLayerBlockRule) {
          const found = find(rule.cssRules, rule.name === 'theme');
          if (found) return found;
        } else if (inTheme && rule instanceof CSSStyleRule && /^:root,\s*:host$/.test(rule.selectorText)) return rule;
      }
      return null;
    };
    for (const sheet of Array.from(document.styleSheets)) {
      const found = find(sheet.cssRules, false);
      if (!found) continue;
      for (const [token, value] of tokens) found.style.setProperty(token, value);
      // the rule holds the build's other theme variables too: it is the @theme rule
      return { selector: found.selectorText, holdsTheme: found.style.getPropertyValue('--font-sans') !== '' };
    }
    return null;
  }, tokens);
  expect(rule, "the page's stylesheet has a :root, :host rule of @theme variables in its theme layer").toEqual({ selector: ':root, :host', holdsTheme: true });
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
}

/** The tokens read in `region` that do not hold the app's value of `set`, with what they hold. */
async function notTheApps(page: Page, region: Region, set: 0 | 1) {
  const tokens = APP_TOKENS.map(t => ({ token: t.token, property: t.property, app: t.value(set) }));
  return page.evaluate(({ region, tokens }) => {
    const probe = document.createElement('div');
    document.querySelector(`[data-testid="tok-${region}"]`)!.appendChild(probe);
    const off: string[] = [];
    for (const { token, property, app } of tokens) {
      probe.removeAttribute('style');
      probe.style.setProperty(property, `var(${token})`);
      const read = getComputedStyle(probe).getPropertyValue(property);
      probe.style.setProperty(property, app);
      const expected = getComputedStyle(probe).getPropertyValue(property);
      if (read !== expected) off.push(`${token}: ${read} (the app's is ${expected})`);
    }
    probe.remove();
    return off;
  }, { region, tokens });
}

/** Emulates the system scheme, opens the harness and sets `<html data-theme>` when asked. */
async function openAt(page: Page, testPage: string, html: 'dark' | 'system' | undefined, os: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: os });
  await page.goto(testPage);
  await page.waitForSelector('[data-testid="design-tokens-section"]');
  await page.evaluate((html) => {
    if (html) document.documentElement.dataset.theme = html;
    document.getAnimations().forEach(a => a.finish());
  }, html);
}

/** Sets --seed-accent on the element (the root, or a region's data-theme element). */
async function seed(page: Page, on: 'root' | Region, color: string) {
  await page.evaluate(({ on, color }) => {
    const el = on === 'root' ? document.documentElement : document.querySelector(`[data-testid="tok-${on}"]`) as HTMLElement;
    el.style.setProperty('--seed-accent', color);
    document.getAnimations().forEach(a => a.finish());
  }, { on, color });
}

test.describe("an app's own value of a token wins over the library's", () => {
  const ROOTS = [
    { label: 'on a page without data-theme', html: undefined, os: 'dark' as const },
    { label: 'under <html data-theme="dark">', html: 'dark' as const, os: 'light' as const },
    { label: 'under <html data-theme="system"> while the system prefers light', html: 'system' as const, os: 'light' as const },
    { label: 'under <html data-theme="system"> while the system prefers dark', html: 'system' as const, os: 'dark' as const },
  ];

  for (const { layer, label: layerLabel } of LAYERS) {
    for (const root of ROOTS) {
      test(`declared on ${APP_ROOT} ${layerLabel} (a Tailwind app's @theme), at the root ${root.label}`, async ({ page, testPage }) => {
        await openAt(page, testPage, root.html, root.os);
        await addAppCss(page, appCss([{ selector: APP_ROOT, set: 0 }], layer), layer);
        expect(await notTheApps(page, 'page', 0), `the app's values ${root.label}`).toEqual([]);
        // a seed on the root derives the library's first series, not the app's
        await seed(page, 'root', '#0d9488');
        expect(await notTheApps(page, 'page', 0), `the app's values ${root.label}, with --seed-accent on the root`).toEqual([]);
      });
    }

    if (layer === 'theme') {
      // How a Tailwind app's @theme really reaches the page: its build merges the app's theme
      // variables into the one `:root, :host` rule it writes at the start of the theme layer, ahead
      // of whatever the library's stylesheets put in that layer. The app's values are written into
      // that rule of the page's stylesheet, in place, and must still be the ones read.
      for (const root of ROOTS) {
        test(`merged into the build's own @theme rule (a Tailwind app's @theme as its build writes it), at the root ${root.label}`, async ({ page, testPage }, testInfo) => {
          test.skip(testInfo.project.name === 'prebuilt', "the prebuilt stylesheet is not built with an app's @theme; an app adds its own stylesheet after it (the cases above)");
          await openAt(page, testPage, root.html, root.os);
          await mergeIntoBuildTheme(page, APP_TOKENS.map(t => [t.token, t.value(0)] as const));
          expect(await notTheApps(page, 'page', 0), `the app's values ${root.label}`).toEqual([]);
          await seed(page, 'root', '#0d9488');
          expect(await notTheApps(page, 'page', 0), `the app's values ${root.label}, with --seed-accent on the root`).toEqual([]);
        });
      }
    }

    for (const sub of [
      { label: 'a dark subtree of a light page', html: undefined, region: 'dark' as const },
      { label: 'a light subtree of a dark page', html: 'dark' as const, region: 'light' as const },
    ]) {
      test(`declared on ${APP_SCHEME} ${layerLabel} (the docs' scheme rule), inside ${sub.label}`, async ({ page, testPage }) => {
        await openAt(page, testPage, sub.html, sub.html === 'dark' ? 'light' : 'dark');
        // the docs' form: the light value on :root, the scheme's value on the data-theme elements
        await addAppCss(page, appCss([{ selector: APP_ROOT, set: 0 }, { selector: APP_SCHEME, set: 1 }], layer), layer);
        expect(await notTheApps(page, sub.region, 1), `the app's values inside ${sub.label}`).toEqual([]);
        // the page around it: the :root value, or the data-theme one where <html> carries data-theme
        expect(await notTheApps(page, 'page', sub.html ? 1 : 0), `the app's values on the page around ${sub.label}`).toEqual([]);
        // a seed on the subtree derives the library's first series there, not the app's
        await seed(page, sub.region, '#0d9488');
        expect(await notTheApps(page, sub.region, 1), `the app's values inside ${sub.label}, with --seed-accent on it`).toEqual([]);
      });
    }
  }

  // The components do not read these names, so an app's value of every one of them restyles no
  // component: the colors, shadows and motion of everything in the section and of the Popup, Menu
  // and Modal are the same with and without it. (--transition-duration and --transition-timing,
  // which the components read, are not among them: the last block of this file.)

  async function snapshot(page: Page) {
    const read = (settle: boolean) => page.evaluate((settle) => {
      // the section is read with no focus left over from closing an overlay (it goes back to the
      // trigger, which then looks focused); an open overlay is read as the same steps leave it
      if (settle) (document.activeElement as HTMLElement | null)?.blur?.();
      document.getAnimations().forEach(a => a.finish());
      const els = Array.from(document.querySelectorAll(['[data-testid="design-tokens-section"] *', ...['popup', 'menu', 'modal'].flatMap(o => [`[data-testid$="-${o}"]`, `[data-testid$="-${o}"] *`])].join(', ')))
        .filter(el => !el.closest('[data-testid$="-tw"]'));
      return els.map(el => {
        const s = getComputedStyle(el);
        const ph = el.matches('input') ? getComputedStyle(el, '::placeholder').color : '';
        return `${el.getAttribute('data-testid') ?? el.tagName}: ${[s.color, s.backgroundColor, s.borderTopColor, s.boxShadow, s.outlineColor, ph,
          s.transitionDuration, s.transitionTimingFunction, s.animationDuration, s.animationTimingFunction].join(' | ')}`;
      });
    }, settle);
    await page.mouse.move(0, 0);
    const out = { section: await read(true), overlays: [] as string[][] };
    for (const overlay of OVERLAYS) {
      await openOverlay(page, 'page', overlay.trigger, overlay.el);
      out.overlays.push(await read(false));
      await closeOverlay(page, 'page', overlay.el);
    }
    return out;
  }

  for (const { layer, label: layerLabel } of LAYERS) {
    for (const html of [undefined, 'dark'] as const) {
      const pageLabel = html ? 'the dark page' : 'the light page';
      test(`declared on ${APP_ROOT} and ${APP_SCHEME} ${layerLabel}, it restyles no component on ${pageLabel}`, async ({ page, testPage }) => {
        await openAt(page, testPage, html, html ? 'light' : 'dark');
        const before = await snapshot(page);
        await addAppCss(page, appCss([{ selector: APP_ROOT, set: 0 }, { selector: APP_SCHEME, set: 1 }], layer), layer);
        const after = await snapshot(page);
        expect(after.section.filter((s, i) => s !== before.section[i])).toEqual([]);
        for (let i = 0; i < OVERLAYS.length; i++) {
          expect(after.overlays[i].filter((s, j) => s !== before.overlays[i][j]), `the open ${OVERLAYS[i].name}`).toEqual([]);
        }
      });
    }
  }
});

// ── --transition-duration and --transition-timing stay where 1.14.0 declared them ────────────────
//
// The components time their transitions and animations with these two since before the page
// tokens existed, and an app may set them already. 1.14.0 declared them on `:root, :host`: in the
// theme layer of the prebuilt ui.css, and outside any layer in vars.css (the Tailwind pipeline,
// whose build also writes them into its own @theme rule). So whether an app's value of them timed
// the components depended on the pipeline and on where the app put it, and an upgrade must not
// change that: the maintainer's ask was "additive, nothing changes on its own". The four new
// motion names are page tokens (the blocks above); these two are not.
//
// RELEASED is what a build of 1.14.0 (1c17b35f) gave, measured in Chromium on a Button on the page
// and in a dark subtree, with an app's value of 500ms and a curve of its own in each place: 'app'
// where the app's value timed the Button, 'library' where it kept 200ms on the library's curve.

type Timing = 'app' | 'library';
const APP_MOTION = { duration: '500ms', timing: 'cubic-bezier(0.1, 0.5, 0.6, 0.7)' };
const TIMED: Record<Timing, string> = {
  app: `0.5s ${APP_MOTION.timing}`,
  library: '0.2s cubic-bezier(0.215, 0.61, 0.355, 1)',
};
const MOTION = `--transition-duration: ${APP_MOTION.duration}; --transition-timing: ${APP_MOTION.timing};`;

const RELEASED: { place: string; css: string; before?: boolean; prebuilt: Timing; tailwind: Timing }[] = [
  { place: 'on :root, :host outside any layer, after the stylesheet', css: `:root, :host { ${MOTION} }`, prebuilt: 'app', tailwind: 'app' },
  // an app's own Tailwind build next to the prebuilt stylesheet writes its @theme like this
  { place: 'on :root, :host in the theme layer, after the stylesheet', css: `@layer theme { :root, :host { ${MOTION} } }`, prebuilt: 'app', tailwind: 'library' },
  { place: 'on :root, :host in the theme layer, before the stylesheet', css: `@layer theme { :root, :host { ${MOTION} } }`, before: true, prebuilt: 'library', tailwind: 'library' },
  { place: 'on html in the theme layer, after the stylesheet', css: `@layer theme { html { ${MOTION} } }`, prebuilt: 'library', tailwind: 'library' },
  { place: 'on :root in the base layer, after the stylesheet', css: `@layer base { :root { ${MOTION} } }`, prebuilt: 'app', tailwind: 'library' },
  { place: "on :root in a cascade layer of the app's own, after the stylesheet", css: `@layer app { :root { ${MOTION} } }`, prebuilt: 'app', tailwind: 'library' },
  { place: 'on :root outside any layer, before the stylesheet', css: `:root { ${MOTION} }`, before: true, prebuilt: 'app', tailwind: 'library' },
  { place: 'on html outside any layer, after the stylesheet', css: `html { ${MOTION} }`, prebuilt: 'app', tailwind: 'library' },
];

/** The Buttons read: one that follows the page, and one in a data-theme="dark" subtree. */
const TIMED_BUTTONS = ['tok-page-popup-trigger', 'tok-dark-popup-trigger'];

/** Each Button's transition duration and curve, as `<testid>: <duration> <curve>`. */
async function buttonTiming(page: Page) {
  return page.evaluate((ids) => ids.map(id => {
    const s = getComputedStyle(document.querySelector(`[data-testid="${id}"]`)!);
    return `${id}: ${s.transitionDuration} ${s.transitionTimingFunction}`;
  }), TIMED_BUTTONS);
}

const expectedTiming = (timing: Timing) => TIMED_BUTTONS.map(id => `${id}: ${TIMED[timing]}`);

test.describe("an app's value of --transition-duration and --transition-timing times the components where it did in 1.14.0", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(!['prebuilt', 'tailwind'].includes(testInfo.project.name), '1.14.0 was measured in the prebuilt and the Tailwind pipeline');
  });

  test('in each place an app may declare them', async ({ page, testPage }, testInfo) => {
    const pipeline = testInfo.project.name as 'prebuilt' | 'tailwind';
    await open(page, testPage);
    // without an app's value, the library's 200ms and curve
    expect(await buttonTiming(page)).toEqual(expectedTiming('library'));
    const found: string[] = [];
    const expected: string[] = [];
    for (const placement of RELEASED) {
      const order = await page.evaluate(({ css, before }) => {
        const style = document.createElement('style');
        style.dataset.appMotion = '';
        style.textContent = css;
        if (before) document.head.insertBefore(style, document.head.firstChild);
        else document.head.appendChild(style);
        // where the app's sheet sits against the library's (the first sheet that declares the duration)
        const declares = (rules: CSSRuleList): boolean => Array.from(rules).some(rule =>
          (rule instanceof CSSStyleRule && rule.style.getPropertyValue('--transition-duration') !== '')
          || ('cssRules' in rule && declares((rule as CSSGroupingRule).cssRules)));
        const sheets = Array.from(document.styleSheets);
        return { app: sheets.findIndex(s => s.ownerNode === style), library: sheets.findIndex(s => s.ownerNode !== style && declares(s.cssRules)) };
      }, { css: placement.css, before: !!placement.before });
      expect(order.library, 'the library declares --transition-duration in a stylesheet of the page').toBeGreaterThan(-1);
      expect(order.app < order.library, `the app's sheet is ${placement.before ? 'before' : 'after'} the library's`).toBe(!!placement.before);
      for (const line of await buttonTiming(page)) found.push(`${placement.place}, ${line}`);
      for (const line of expectedTiming(placement[pipeline])) expected.push(`${placement.place}, ${line}`);
      await page.evaluate(() => document.querySelector('style[data-app-motion]')!.remove());
    }
    expect(found).toEqual(expected);
  });

  test("merged into the build's own @theme rule (a Tailwind app's @theme as its build writes it)", async ({ page, testPage }, testInfo) => {
    test.skip(testInfo.project.name === 'prebuilt', "the prebuilt stylesheet is not built with an app's @theme; an app's own build is a stylesheet next to it (the case above)");
    await open(page, testPage);
    await mergeIntoBuildTheme(page, [['--transition-duration', APP_MOTION.duration], ['--transition-timing', APP_MOTION.timing]]);
    // 1.14.0: vars.css declared them again outside any layer, so the build's @theme value did not
    // reach the components
    expect(await buttonTiming(page)).toEqual(expectedTiming('library'));
  });
});
