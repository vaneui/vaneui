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
// The tokens are additive: overriding one restyles no component.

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

// The chart palette of @vaneui/charts (`--vane-chart-c1` to `c8`), light and dark side.
const CHART_PALETTE: Record<'light' | 'dark', string[]> = {
  light: ['#155dfc', '#ff6900', '#00bba7', '#fe9a00', '#f6339a', '#00a63e', '#7f22fe', '#e7000b'],
  dark: ['#2b7fff', '#f54900', '#009689', '#e17100', '#f6339a', '#00a63e', '#8e51ff', '#fb2c36'],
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

    // The tokens name what the components paint; they do not move it. At their default size a
    // <Card shadow>, a Popup, a Menu dropdown and a Modal paint the md layout shadow, with the
    // scheme's alphas (0.1 and 0.06 light, 0.4 and 0.25 dark), before and after the tokens exist.
    test(`a <Card shadow>, a Popup, a Menu and a Modal still paint the md layout shadow ${ctx.label}`, async ({ page, testPage }) => {
      await open(page, testPage, ctx.pageTheme);
      const [a, b] = ctx.scheme === 'light' ? ['0.1', '0.06'] : ['0.4', '0.25'];
      const md = [`rgba(0, 0, 0, ${a}) 0px 6px 12px -3px`, `rgba(0, 0, 0, ${b}) 0px 2px 4px -1px`];
      expect(paintedLayers(await painted(page, `tok-${ctx.region}-card-shadow`, 'box-shadow')), '<Card shadow>').toEqual(md);
      for (const overlay of OVERLAYS) {
        const el = await openOverlay(page, ctx.region, overlay.trigger, overlay.el);
        expect(paintedLayers(await getStyle(el, 'box-shadow')), `a ${overlay.name}`).toEqual(md);
        await closeOverlay(page, ctx.region, overlay.el);
      }
    });
  }
});
