import * as fs from 'fs';
import * as path from 'path';

// a Windows checkout with core.autocrlf has CRLF line endings; the searches below look for "\n"
const read = (file: string) => fs.readFileSync(path.resolve(__dirname, '../css', file), 'utf-8').replace(/\r\n/g, '\n');
const tokensCss = read('tokens.css');
const rulesCss = read('rules.css');

const DATA_THEME = [':root[data-theme="dark"]', '[data-theme="dark"]', ':host([data-theme="dark"])', '[data-theme="light"]:not(:root)', ':host([data-theme="light"])'];

function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()]));
}

/** Splits a selector list at its top-level commas (not the ones inside :is() or :host()). */
function splitSelectors(list: string): string[] {
  const out: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(') depth++;
    else if (list[i] === ')') depth--;
    else if (list[i] === ',' && depth === 0) { out.push(list.slice(start, i)); start = i + 1; }
  }
  return [...out, list.slice(start)].map(s => s.trim());
}

/** The body of the rule whose selector list is exactly `selectors`, searched in `css`. */
function ruleBody(css: string, selectors: string[]): string | undefined {
  for (const m of css.matchAll(/(^|\n)([^{}\n][^{}]*?)\s*\{([^{}]*)\}/g)) {
    const list = splitSelectors(m[2].replace(/\/\*[\s\S]*?\*\//g, ''));
    if (list.join() === selectors.join()) return m[3];
  }
  return undefined;
}

/** The text between `@media (prefers-contrast: more) {` and its closing brace. */
function contrastBlock(): string {
  const start = tokensCss.indexOf('@media (prefers-contrast: more) {');
  expect(start).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = tokensCss.indexOf('{', start); i < tokensCss.length; i++) {
    if (tokensCss[i] === '{') depth++;
    if (tokensCss[i] === '}' && --depth === 0) return tokensCss.slice(start, i + 1);
  }
  throw new Error('unclosed @media block');
}

// Neutral grays only (chroma 0): for an achromatic OKLCH colour the linear RGB channels are L^3,
// so the relative luminance is L^3 too.
function luminance(color: string): number {
  if (/^(#fff|#ffffff|white)$/i.test(color)) return 1;
  const m = color.match(/^oklch\(([\d.]+)% 0 0\)$/);
  if (!m) throw new Error(`not a neutral gray: ${color}`);
  return (Number(m[1]) / 100) ** 3;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const sides = (pair: string) => {
  const m = pair.match(/^light-dark\((.+), (.+)\)$/);
  if (!m) throw new Error(`not a light-dark() pair: ${pair}`);
  return { light: m[1], dark: m[2] };
};

const schemePairs = declarations(ruleBody(tokensCss, DATA_THEME)!);
const page = { light: '#fff', dark: sides(schemePairs.get('color-bg-primary')!).dark };
const raised = sides(schemePairs.get('color-bg-raised') ?? 'light-dark(#fff, oklch(20.5% 0 0))').dark;

describe('more contrast (prefers-contrast: more)', () => {
  const block = contrastBlock();
  const lightValues = declarations(ruleBody(block, [':root', ':host'])!);
  const pairs = declarations(ruleBody(block, DATA_THEME)!);

  it('raises the same tokens for pages with and without data-theme', () => {
    expect([...lightValues.keys()].sort()).toEqual([...pairs.keys()].sort());
    expect(pairs.size).toBeGreaterThanOrEqual(6);
    for (const [name, value] of pairs) {
      expect([name, sides(value).light]).toEqual([name, lightValues.get(name)]);
    }
  });

  it('only overrides scheme tokens that already have a light and dark pair', () => {
    for (const name of pairs.keys()) expect([name, schemePairs.has(name)]).toEqual([name, true]);
  });

  it('comes after the scheme pairs, so its declarations win', () => {
    expect(tokensCss.indexOf('@media (prefers-contrast: more)')).toBeGreaterThan(tokensCss.indexOf(DATA_THEME.join(',\n')));
  });

  it('gives secondary and tertiary text at least 7:1 on the page and on raised surfaces, in both schemes', () => {
    for (const name of ['color-text-secondary', 'color-text-tertiary']) {
      const { light, dark } = sides(pairs.get(name)!);
      expect(contrast(light, page.light)).toBeGreaterThanOrEqual(7);
      expect(contrast(dark, page.dark)).toBeGreaterThanOrEqual(7);
      expect(contrast(dark, raised)).toBeGreaterThanOrEqual(7);
    }
  });

  it('gives surface and field borders and the off Switch track at least 3:1, in both schemes', () => {
    for (const name of ['color-border-primary', 'color-border-secondary', 'color-border-tertiary', 'color-border-form', 'color-bg-toggle']) {
      const { light, dark } = sides(pairs.get(name)!);
      expect([name, contrast(light, page.light) >= 3]).toEqual([name, true]);
      expect([name, contrast(dark, page.dark) >= 3]).toEqual([name, true]);
      expect([name, contrast(dark, raised) >= 3]).toEqual([name, true]);
    }
  });

  it('only ever strengthens a token against the page', () => {
    for (const [name, value] of pairs) {
      const more = sides(value);
      const base = sides(schemePairs.get(name)!);
      expect([name, contrast(more.light, page.light) > contrast(base.light, page.light)]).toEqual([name, true]);
      expect([name, contrast(more.dark, page.dark) > contrast(base.dark, page.dark)]).toEqual([name, true]);
    }
  });
});

describe('24px targets on Checkbox, Radio and Switch', () => {
  // hit area = box + 2 * -inset, inset = min(0px, (box - 24px) / 2 - 1px)
  const hit = (box: number) => box - 2 * Math.min(0, (box - 24) / 2 - 1);

  it('extends a box under 24px to at least 24px and leaves a larger box alone', () => {
    for (const box of [10, 12, 14, 16, 18, 20, 22]) expect(hit(box)).toBeGreaterThanOrEqual(24);
    for (const box of [26, 28, 32]) expect(hit(box)).toBe(box);
  });

  it('draws the area as an invisible pseudo-element of the input itself, so a click there toggles it', () => {
    // the control takes the font of its line, so the 1lh cap below is that line
    expect(rulesCss).toContain(':is(.vane-checkbox, .vane-radio, .vane-switch) { position: relative; font: inherit; }');
    expect(rulesCss).toMatch(/:is\(\.vane-checkbox, \.vane-radio\)::before \{\s*content: "";\s*position: absolute;\s*inset: min\(0px, calc\(\(var\(--size\) - 24px\) \/ 2 - 1px\)\);/);
    // a Switch track is wider than it is tall: each axis gets its own inset
    expect(rulesCss).toMatch(/\.vane-switch::before \{[^}]*inset-block: min\(0px, calc\(\(var\(--size\) - 24px\) \/ 2 - 1px\)\);[^}]*inset-inline: min\(0px, calc\(\(var\(--switch-w\) - 24px\) \/ 2 - 1px\)\);/);
  });

  it('stops the area at the line the control sits on, up and down, so it adds nothing to scroll', () => {
    const lineCap = 'inset-block: max(min(0px, calc((var(--size) - 24px) / 2 - 1px)), min(0px, calc((var(--size) - 1lh) / 2)));';
    for (const selector of [':is(.vane-checkbox, .vane-radio)::before', '.vane-switch::before']) {
      const body = ruleBody(rulesCss, [selector]);
      expect(body).toContain(lineCap);
      // the capped value comes after the plain one, so a browser without lh keeps the plain one
      expect(body!.indexOf(lineCap)).toBeGreaterThan(body!.indexOf('min(0px, calc((var(--size) - 24px) / 2 - 1px))'));
    }
  });

  it('lets the pointer through the marks drawn over the box (check, dot, knob)', () => {
    expect(rulesCss).toContain(':is(.vane-checkbox, .vane-radio, .vane-switch) ~ * { position: relative; pointer-events: none; }');
  });
});

describe('text field focus', () => {
  const componentsEnd = rulesCss.indexOf('\n}\n', rulesCss.indexOf('@layer components {'));
  const focusAt = rulesCss.indexOf(':is(.vane-input, .vane-select, .vane-textarea):focus-visible {');

  it('is unlayered, so it beats the focus-visible outline utility', () => {
    expect(focusAt).toBeGreaterThan(componentsEnd);
  });

  it('draws the border in the focus color with a halo instead of an outline outside the border', () => {
    const body = ruleBody(rulesCss.slice(componentsEnd), [':is(.vane-input, .vane-select, .vane-textarea):focus-visible'])!;
    expect(body).toContain('outline: none;');
    expect(body).toContain('box-shadow: inset 0 0 0 1px var(--focus-color), 0 0 0 3px color-mix(in oklab, var(--focus-color) 50%, transparent);');
  });

  it('keeps the danger color on an invalid field, through the prop or :user-invalid', () => {
    const body = ruleBody(rulesCss.slice(componentsEnd), [':is(.vane-input, .vane-select, .vane-textarea):is([data-status="error"], :user-invalid):focus-visible'])!;
    expect(body).toContain('var(--vane-danger-ink)');
    expect(body).not.toContain('--focus-color');
  });

  it('leaves buttons and toggles on the outline ring', () => {
    const focusRules = [...rulesCss.slice(componentsEnd).matchAll(/^([^\s{}][^{}]*):focus-visible\s*\{/gm)].map(m => m[1]);
    for (const selector of focusRules) expect(selector).not.toMatch(/vane-(button|icon-button|checkbox|radio|switch)/);
  });
});

describe('Switch track and knob tokens', () => {
  const theme = declarations(tokensCss.slice(tokensCss.indexOf('@theme {'), tokensCss.indexOf('\n}\n')));

  it('declares the off track and knob colors in @theme and as scheme pairs', () => {
    for (const name of ['color-bg-toggle', 'color-bg-toggle-knob']) {
      expect([name, theme.has(name)]).toEqual([name, true]);
      expect([name, schemePairs.get(name)]).toEqual([name, expect.stringMatching(/^light-dark\(/)]);
    }
  });

  it('paints a filled Switch from them and keeps the field colors for outline and ghost', () => {
    expect(rulesCss).toContain('.vane-switch { --vane-switch-track: var(--color-bg-form); }');
    expect(rulesCss).toContain('.vane-switch-wrapper { --vane-switch-knob: var(--color-border-form); }');
    expect(rulesCss).toContain('.vane-switch[data-variant="filled"] { --vane-switch-track: var(--color-bg-toggle); }');
    expect(rulesCss).toContain('.vane-switch-wrapper[data-variant="filled"] { --vane-switch-knob: var(--color-bg-toggle-knob); }');
  });

  it('draws the off track of a filled Switch with no edge', () => {
    expect(ruleBody(rulesCss, ['.vane-switch[data-variant="filled"]:not(:checked)'])).toMatch(/--border-color: transparent;\s*--ring-color: transparent;/);
  });
});

describe('outline Alert status cue', () => {
  const plain = ['.vane-alert[data-variant="outline"]:not(:has(> svg, > .vane-icon, > .vane-col, > .vane-stack))'];

  it('colors the text of a plain message, so a status Alert without an icon or a title still shows its status', () => {
    expect(ruleBody(rulesCss, plain)).toMatch(/--text-color:\s*var\(--app-text\)/);
  });

  it('keeps the strip neutral and colors the icon and the title when the Alert has them', () => {
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"]'])).toMatch(/--text-color:\s*var\(--color-text-primary\)/);
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"] > svg'])).toMatch(/color:\s*var\(--app-text\)/);
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"] > :is(.vane-col, .vane-stack) > .vane-text:first-child'])).toMatch(/--text-color:\s*var\(--app-text\)/);
  });
});
