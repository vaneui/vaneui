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

// A scheme rule may also name the data-theme="system" selectors: a region that follows the
// operating system takes the same declarations as both schemes.
const SYSTEM_SELECTOR = /data-theme="system"/;
const SYSTEM = [':root[data-theme="system"]', '[data-theme="system"]', ':host([data-theme="system"])'];

/** The rule whose selector list is exactly `selectors`, besides any data-theme="system" ones, searched in `css`. */
function findRule(css: string, selectors: string[]): { selectors: string[]; body: string } | undefined {
  for (const m of css.matchAll(/(^|\n)([^{}\n][^{}]*?)\s*\{([^{}]*)\}/g)) {
    const list = splitSelectors(m[2].replace(/\/\*[\s\S]*?\*\//g, ''));
    if (list.filter(s => !SYSTEM_SELECTOR.test(s)).join() === selectors.join()) return { selectors: list, body: m[3] };
  }
  return undefined;
}

/** The body of the rule whose selector list is `selectors` (plus any data-theme="system" ones), searched in `css`. */
function ruleBody(css: string, selectors: string[]): string | undefined {
  return findRule(css, selectors)?.body;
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

  it('reaches a data-theme="system" region (root, subtree and shadow host) with the same pairs as dark and light', () => {
    // a region that follows the operating system takes the scheme pairs and, under more contrast,
    // the raised pairs, through the same rules as the dark and light selectors, so the ordering
    // above holds for it too
    const schemeRule = findRule(tokensCss, DATA_THEME)!.selectors;
    const contrastRule = findRule(block, DATA_THEME)!.selectors;
    for (const selector of SYSTEM) {
      expect([selector, schemeRule.includes(selector)]).toEqual([selector, true]);
      expect([selector, contrastRule.includes(selector)]).toEqual([selector, true]);
    }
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
    for (const name of ['color-border-primary', 'color-border-secondary', 'color-border-tertiary', 'color-border-form', 'color-border-toggle', 'color-bg-toggle']) {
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
  const field = ':is(.vane-input, .vane-select, .vane-textarea).vane-field-focus';
  const focusAt = rulesCss.indexOf(`${field}:focus-visible {`);

  it('is unlayered, so it beats the focus-visible outline utility', () => {
    expect(focusAt).toBeGreaterThan(componentsEnd);
  });

  it('draws the border in the focus color with a halo instead of an outline outside the border', () => {
    const body = ruleBody(rulesCss.slice(componentsEnd), [`${field}:focus-visible`])!;
    expect(body).toContain('outline: none;');
    // a 1px line inside the field's edge and a 3px halo around it. Their colors are checked in a
    // browser, where they resolve: at 3:1 on every surface and variant, and in the --focus-color a
    // user sets on the field (e2e/focus-ring-contrast.spec.ts)
    expect(body).toMatch(/box-shadow:\s*inset 0 0 0 1px [^;]+,\s*0 0 0 3px [^;]+;/);
  });

  it('keeps the danger color on an invalid field, through the prop or :user-invalid', () => {
    const body = ruleBody(rulesCss.slice(componentsEnd), [`${field}:is([data-status="error"], :user-invalid):focus-visible`])!;
    expect(body).toContain('var(--vane-danger-ink)');
    // what focus adds to an invalid field may take another color: the danger color is a mid tone a
    // fill matches (on the danger fill, 1.1:1), and a focused invalid field has to show focus at 3:1
    // on every surface (e2e/focus-ring-contrast.spec.ts, "focus on an invalid field")
  });

  it('applies only to a field that carries the focusVisible marker, so noFocusVisible turns it off', () => {
    const fieldFocusRules = [...rulesCss.slice(componentsEnd).matchAll(/^([^\s{}][^{}]*):focus-visible\s*\{/gm)]
      .map(m => m[1])
      .filter(selector => /vane-(input|select|textarea)\b/.test(selector) && !selector.includes('vane-segmented'));
    expect(fieldFocusRules.length).toBeGreaterThan(0);
    for (const selector of fieldFocusRules) expect(selector).toContain('.vane-field-focus');
  });

  it('leaves buttons and toggles on the outline ring', () => {
    const focusRules = [...rulesCss.slice(componentsEnd).matchAll(/^([^\s{}][^{}]*):focus-visible\s*\{/gm)].map(m => m[1]);
    for (const selector of focusRules) expect(selector).not.toMatch(/vane-(button|icon-button|checkbox|radio|switch)/);
  });
});

describe('tertiary text', () => {
  // A tertiary Button, Badge or Chip draws tertiary text on the tertiary tint (U-11: 4.35:1 before).
  const theme = declarations(tokensCss.slice(tokensCss.indexOf('@theme {'), tokensCss.indexOf('\n}\n')));

  it('reaches 4.5:1 on its own tint and stays lighter than secondary text, in both schemes', () => {
    const text = sides(schemePairs.get('color-text-tertiary')!);
    const tint = sides(schemePairs.get('color-bg-tertiary')!);
    const secondary = sides(schemePairs.get('color-text-secondary')!);
    expect(theme.get('color-text-tertiary')).toBe(text.light);
    expect(contrast(text.light, tint.light)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text.dark, tint.dark)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text.light, page.light)).toBeLessThan(contrast(secondary.light, page.light));
    expect(contrast(text.dark, page.dark)).toBeLessThan(contrast(secondary.dark, page.dark));
  });
});

describe('the edge of an unchecked Checkbox, Radio and Switch', () => {
  // WCAG 1.4.11: the parts that show where a control is reach 3:1 against what is around it. An
  // unchecked box, an off track and the knob of an outline Switch are drawn only by these colors.
  const theme = declarations(tokensCss.slice(tokensCss.indexOf('@theme {'), tokensCss.indexOf('\n}\n')));

  it('reaches 3:1 on the page and on a raised Card, in both schemes', () => {
    for (const name of ['color-border-toggle', 'color-bg-toggle']) {
      const { light, dark } = sides(schemePairs.get(name)!);
      expect([name, theme.get(name)]).toEqual([name, light]);
      expect([name, contrast(light, page.light) >= 3]).toEqual([name, true]);
      expect([name, contrast(dark, page.dark) >= 3]).toEqual([name, true]);
      expect([name, contrast(dark, raised) >= 3]).toEqual([name, true]);
    }
  });

  it('draws the unchecked Checkbox, Radio and Switch with it (the fill\'s text color on a fill), and leaves text fields on the form border', () => {
    for (const control of ['.vane-checkbox', '.vane-radio', '.vane-switch']) {
      expect([control, ruleBody(rulesCss, [`${control}[data-variant]`])]).toEqual([control, expect.stringMatching(/--border-color: var\(--vane-fill-ink, var\(--color-border-toggle\)\);\s*--ring-color: var\(--vane-fill-ink, var\(--color-border-toggle\)\);/)]);
    }
    expect(ruleBody(rulesCss, [':is(.vane-input, .vane-select, .vane-textarea)[data-appearance="primary"][data-variant="outline"]'])).toMatch(/--ring-color: var\(--color-border-form\);/);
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

  it('paints a filled Switch from them and keeps the field track for outline and ghost', () => {
    expect(rulesCss).toContain('.vane-switch { --vane-switch-track: var(--color-bg-form); }');
    expect(rulesCss).toContain('.vane-switch-wrapper { --vane-switch-knob: var(--color-border-toggle); }');
    expect(rulesCss).toContain('.vane-switch[data-variant="filled"] { --vane-switch-track: var(--color-bg-toggle); }');
    expect(rulesCss).toContain('.vane-switch-wrapper[data-variant="filled"] { --vane-switch-knob: var(--color-bg-toggle-knob); }');
  });

  it('draws the off track of a filled Switch with no edge, except on a fill', () => {
    expect(ruleBody(rulesCss, ['.vane-switch[data-variant="filled"]:not(:checked)'])).toMatch(/--border-color: var\(--vane-fill-ink, transparent\);\s*--ring-color: var\(--vane-fill-ink, transparent\);/);
  });
});

describe('outline Alert status cue', () => {
  const plain = ['.vane-alert[data-variant="outline"]:not(:has(> svg, > .vane-icon, > .vane-col, > .vane-stack))'];

  it('colors the text of a plain message, so a status Alert without an icon or a title still shows its status', () => {
    expect(ruleBody(rulesCss, plain)).toMatch(/--text-color:\s*var\(--app-text\)/);
  });

  it('keeps the message neutral and colors the icon and the title when the Alert has them', () => {
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"]'])).toMatch(/--text-color:\s*var\(--color-text-primary\)/);
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"] > svg'])).toMatch(/color:\s*var\(--app-text\)/);
    expect(ruleBody(rulesCss, ['.vane-alert[data-variant="outline"] > :is(.vane-col, .vane-stack) > .vane-text:first-child'])).toMatch(/--text-color:\s*var\(--app-text\)/);
  });
});

describe('Select list highlight', () => {
  const outlineOption = ['.vane-select[data-variant="outline"] option:not(:disabled):hover', '.vane-select[data-variant="outline"] option:not(:disabled):focus'];

  it('tints the option under the pointer or keyboard focus of an outline field, whose own hover color is its surface', () => {
    // an outline field does not tint on hover, and its options inherit that --bg-hover-color
    expect(ruleBody(rulesCss, [':is(.vane-input, .vane-select, .vane-textarea)[data-variant="outline"]'])).toMatch(/--bg-hover-color:\s*var\(--bg-color\)/);
    expect(ruleBody(rulesCss, outlineOption)).toMatch(/background-color:\s*var\(--app-bg-hover\)/);
    // after the rule for every variant, so it wins at the same specificity
    const general = rulesCss.indexOf('.vane-select option:not(:disabled):focus {');
    expect(general).toBeGreaterThan(-1);
    expect(rulesCss.indexOf(outlineOption[1])).toBeGreaterThan(general);
  });
});

describe('concentric corners in lists', () => {
  it('takes the inset of the list off the corners of a Select option', () => {
    expect(ruleBody(rulesCss, ['.vane-select option'])).toContain('border-radius: max(0px, var(--vane-picker-br) - var(--vane-picker-pad) - 1px);');
    expect(rulesCss).toContain('border-radius: max(0px, var(--vane-picker-br) * var(--squircle-scale) - var(--vane-picker-pad) - 1px);');
  });

  it('takes the inset of the dropdown off the corners of a Menu item with the dropdown\'s shape', () => {
    const rounded = '.vane-popup[data-menu-dropdown].rounded-\\(--br\\) > .vane-popup-scroll > .vane-menu-item.rounded-\\(--br\\)';
    const squircle = '.vane-popup[data-menu-dropdown].vane-squircle > .vane-popup-scroll > .vane-menu-item.vane-squircle';
    expect(ruleBody(rulesCss, [rounded, squircle])).toMatch(/--br:\s*var\(--vane-menu-item-br\)/);
    expect(ruleBody(rulesCss, [squircle])).toMatch(/--br-squircle:\s*var\(--vane-menu-item-br-squircle\)/);
    expect(ruleBody(rulesCss, ['.vane-popup[data-menu-dropdown][data-size]'])).toMatch(/--vane-menu-item-br:\s*max\(0px, var\(--br\) - var\(--vane-menu-pad\) - var\(--vane-menu-bw\)\)/);
  });
});

describe('Textarea padding', () => {
  const units = (selector: string) => declarations(ruleBody(rulesCss, [selector]) ?? '');

  it('has the padding of an Input at every size', () => {
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const input = units(`:is(.vane-input, .vane-input-section)[data-size="${size}"]`);
      const textarea = units(`.vane-textarea[data-size="${size}"]`);
      expect([size, textarea.get('py-unit')]).toEqual([size, input.get('py-unit')]);
      expect([size, textarea.get('aspect-ratio') ?? '2']).toEqual([size, input.get('aspect-ratio') ?? '2']);
    }
  });
});
