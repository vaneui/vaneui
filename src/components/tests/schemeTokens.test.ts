import * as fs from 'fs';
import * as path from 'path';
import postcss, { type AtRule, type Rule } from 'postcss';

// a Windows checkout with core.autocrlf has CRLF line endings; the searches below look for "\n"
const tokensCss = fs.readFileSync(path.resolve(__dirname, '../css/tokens.css'), 'utf-8').replace(/\r\n/g, '\n');
const paletteCss = fs.readFileSync(require.resolve('tailwindcss/theme.css'), 'utf-8');

const DARK = [':root[data-theme="dark"]', '[data-theme="dark"]', ':host([data-theme="dark"])'];
const LIGHT = ['[data-theme="light"]:not(:root)', ':host([data-theme="light"])'];

function declarations(block: string): Map<string, string> {
  return new Map([...block.matchAll(/^\s*--([a-z0-9-]+):\s*([^;]+);/gm)].map(m => [m[1], m[2].trim()]));
}

const themeEnd = tokensCss.indexOf('\n}\n');
const themeBlock = tokensCss.slice(tokensCss.indexOf('@theme {'), themeEnd);
const rules = [...tokensCss.slice(themeEnd + 2).matchAll(/^([^\s/*{}][^{}]*?)\s*\{([^{}]*)\n\}/gm)]
  .map(m => ({ selectors: m[1].split(',').map(s => s.trim()), body: m[2] }));
// A scheme rule may also name the data-theme="system" selectors (a region that follows the
// operating system takes the same declarations as both schemes); `selectors` are the ones it must
// name besides those.
const SYSTEM_SELECTOR = /data-theme="system"/;
const rule = (selectors: string[]) =>
  rules.find(r => r.selectors.filter(s => !SYSTEM_SELECTOR.test(s)).join() === selectors.join());

const themeTokens = declarations(themeBlock);
const palette = declarations(paletteCss);
// A var() is followed to tokens.css's own @theme first (the neutral ramp lives there), then to the
// Tailwind palette.
const resolve = (value?: string, depth = 0): string | undefined => {
  const ref = value?.match(/^var\(--([a-z0-9-]+)\)$/);
  if (!ref || depth > 8) return value;
  return resolve(themeTokens.get(ref[1]) ?? palette.get(ref[1]), depth + 1);
};

describe('dark and light scheme tokens', () => {
  it('keeps light-dark() out of @theme, where compiled builds would resolve it once on :root', () => {
    expect(themeBlock).not.toContain('light-dark(');
  });

  it('pairs each scheme color on every data-theme element, light side equal to @theme', () => {
    const pairs = declarations(rule([...DARK, ...LIGHT])!.body);
    expect(pairs.size).toBeGreaterThan(50);
    for (const [name, value] of pairs) {
      const [, light, dark] = value.match(/^light-dark\((.+), (.+)\)$/) ?? [];
      expect([name, light]).toEqual([name, resolve(themeTokens.get(name))]);
      expect([name, dark]).toEqual([name, expect.not.stringContaining('var(')]);
    }
  });

  it('sets the color scheme, shadow alphas and dark switch per data-theme, with light values equal to @theme', () => {
    const dark = rule(DARK)!;
    const light = rule(LIGHT)!;
    expect(dark.body).toContain('color-scheme: dark;');
    expect(light.body).toContain('color-scheme: light;');
    expect([...declarations(dark.body).keys()]).toEqual(['shadow-alpha', 'shadow-alpha-soft', 'vane-dark-mix', 'color-bg-raised']);
    expect(declarations(dark.body).get('vane-dark-mix')).toBe('100%');
    expect(themeTokens.get('vane-dark-mix')).toBe('0%');
    expect(declarations(light.body)).toEqual(new Map([
      ['shadow-alpha', themeTokens.get('shadow-alpha')],
      ['shadow-alpha-soft', themeTokens.get('shadow-alpha-soft')],
      ['vane-dark-mix', themeTokens.get('vane-dark-mix')],
      ['color-bg-raised', 'initial'],
    ]));
  });

  it('sets --color-bg-raised only in the dark scheme, so raised surfaces keep the page color in light', () => {
    // unset in @theme and in a light subtree: the rules fall back to --color-bg-primary, resolved on
    // each component, so a scoped override of the page color still reaches Cards and Buttons
    expect(themeTokens.has('color-bg-raised')).toBe(false);
    expect(declarations(rule(DARK)!.body).get('color-bg-raised')).toBe('oklch(20.5% 0 0)');
    expect(declarations(rule([...DARK, ...LIGHT])!.body).get('color-bg-secondary')).toContain('oklch(20.5% 0 0)');
  });

  it('composes the shadow tokens again on a data-theme subtree, from the @theme strings', () => {
    // a custom property resolves where it is declared: composed only on :root, a subtree kept
    // the page's alphas, so a dark subtree drew light shadows and a light island dark ones. That
    // holds for every composed shadow token of @theme; only the inputs (color and alphas) are left
    // out. The elevation tokens are checked below, by the value they resolve to in a subtree.
    const shadowTokens = [...themeTokens.keys()].filter(name => /^shadow-/.test(name) && !/^shadow-(color|alpha)/.test(name));
    expect(shadowTokens.filter(name => /^shadow-(ui|layout)-/.test(name))).toHaveLength(10);
    const subtree = rule(['[data-theme="dark"]:not(:root)', '[data-theme="light"]:not(:root)']);
    expect(subtree).toBeDefined();
    expect(declarations(subtree!.body)).toEqual(new Map(shadowTokens.map(name => [name, themeTokens.get(name)])));
  });
});

/**
 * The elevation tokens (--shadow-raised, -overlay, -dialog) are the shadows of a <Card shadow>, a
 * Popup and a Modal, with the scheme's alphas. A custom property resolves its var() on the element
 * that declares it, so a token declared on :root alone, or one that reads a shadow composed on
 * :root alone, gives a dark subtree of a light page the light shadow. This reads tokens.css the way
 * a browser computes a custom property, and checks what a page reads in each kind of region.
 */
describe('elevation tokens in a data-theme region', () => {
  type Source = { selector: string; layered: boolean; media: string[]; props: Map<string, string>; order: number };
  interface Env { prefersDark: boolean }

  /** The rules of tokens.css that declare custom properties, in source order. The first @theme
   *  block is what a build declares on :root and :host in the theme layer; `@theme default
   *  reference` declares nothing. This is the vars.css build: the plain rules unlayered, @theme and
   *  `@layer theme` in the theme layer. */
  const sources: Source[] = [];
  postcss.parse(tokensCss).walk(node => {
    const isTheme = node.type === 'atrule' && node.name === 'theme';
    if (node.type !== 'rule' && !isTheme) return;
    if (isTheme && (node as AtRule).params !== '') return;
    const props = new Map<string, string>();
    (node as Rule | AtRule).each(child => {
      if (child.type === 'decl' && child.prop.startsWith('--')) props.set(child.prop, child.value.trim());
    });
    const media: string[] = [];
    let layered = isTheme;
    for (let p = node.parent; p && p.type === 'atrule'; p = p.parent) {
      const at = p as AtRule;
      if (at.name === 'media') media.push(at.params);
      if (at.name === 'layer') layered = true;
    }
    sources.push({ selector: isTheme ? ':root, :host' : (node as Rule).selector, layered, media, props, order: sources.length });
  });

  /** Split a selector list at its top-level commas. */
  function splitList(list: string): string[] {
    const items: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i] === '(' || list[i] === '[') depth++;
      if (list[i] === ')' || list[i] === ']') depth--;
      if (list[i] === ',' && depth === 0) { items.push(list.slice(start, i).trim()); start = i + 1; }
    }
    items.push(list.slice(start).trim());
    return items.filter(Boolean);
  }

  /** The selectors that can match a light-DOM element: `:host` matches only a shadow host (and
   *  jsdom does not parse it), so it is dropped, also inside :where() and :is(). */
  function lightDom(list: string): string[] {
    return splitList(list).flatMap(item => {
      if (item.startsWith(':host')) return [];
      const group = item.match(/^:(where|is)\((.*)\)$/);
      if (!group) return [item];
      const inner = lightDom(group[2]);
      return inner.length ? [`:${group[1]}(${inner.join(', ')})`] : [];
    });
  }

  /** Classes, attributes and pseudo-classes of a selector (no ids or types occur in tokens.css):
   *  :where() counts nothing, :not() and :is() count their argument. */
  function specificity(selector: string): number {
    const counted = selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '').replace(/:(not|is)\(/g, '(');
    return (counted.match(/\[|\.[\w-]|:[\w-]+/g) ?? []).length;
  }

  function mediaMatches(query: string, env: Env): boolean {
    return query.split(/\s+and\s+/).every(part => {
      if (part === 'screen' || part === 'all') return true;
      if (part === '(prefers-color-scheme: dark)') return env.prefersDark;
      if (part === '(prefers-color-scheme: light)') return !env.prefersDark;
      return false; // print, more contrast and any other preference: a plain screen has none
    });
  }

  /** The computed value of a custom property on an element, var() substituted on that element. */
  function computed(el: Element, name: string, env: Env): string | undefined {
    const candidates = sources.flatMap(source => {
      const value = source.props.get(name);
      if (value === undefined || !source.media.every(q => mediaMatches(q, env))) return [];
      const matching = lightDom(source.selector).filter(selector => el.matches(selector));
      if (!matching.length) return [];
      return [{ value, rank: [source.layered ? 0 : 1, Math.max(...matching.map(specificity)), source.order] }];
    });
    candidates.sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.rank[2] - b.rank[2]);
    const winner = candidates.pop();
    if (!winner) return el.parentElement ? computed(el.parentElement, name, env) : undefined;
    return substitute(el, winner.value, env);
  }

  function substitute(el: Element, value: string, env: Env): string {
    const at = value.indexOf('var(');
    if (at < 0) return value;
    let depth = 0;
    let end = at + 3;
    for (; end < value.length; end++) {
      if (value[end] === '(') depth++;
      if (value[end] === ')' && --depth === 0) break;
    }
    const inner = value.slice(at + 4, end);
    const comma = splitList(inner).length > 1 ? inner.indexOf(',') : -1;
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    const resolved = computed(el, name, env) ?? (fallback === undefined ? undefined : substitute(el, fallback, env));
    if (resolved === undefined) throw new Error(`${name} has no value on <${el.tagName.toLowerCase()}>`);
    return substitute(el, value.slice(0, at) + resolved + value.slice(end + 1), env);
  }

  /** A page with an optional data-theme on <html>, and an optional data-theme region in it. */
  function page(htmlTheme?: string, regionTheme?: string): Element {
    const doc = document.implementation.createHTMLDocument('');
    if (htmlTheme) doc.documentElement.setAttribute('data-theme', htmlTheme);
    if (!regionTheme) return doc.documentElement;
    const region = doc.createElement('div');
    region.setAttribute('data-theme', regionTheme);
    doc.body.appendChild(region);
    return region;
  }

  const LIGHT_SCREEN: Env = { prefersDark: false };
  const DARK_SCREEN: Env = { prefersDark: true };
  const elevation = [...declarations(
    tokensCss.slice(tokensCss.indexOf('@theme default reference'), tokensCss.indexOf('\n}\n', tokensCss.indexOf('@theme default reference'))),
  ).keys()].filter(name => name.startsWith('shadow-')).map(name => `--${name}`);

  it('names the three elevation tokens for a build', () => {
    expect(elevation).toEqual(['--shadow-raised', '--shadow-overlay', '--shadow-dialog']);
  });

  it.each(elevation)('%s resolves in each region to the shadow of its scheme', token => {
    const lightPage = computed(page(), token, LIGHT_SCREEN);
    const darkPage = computed(page('dark'), token, LIGHT_SCREEN);
    // the two schemes differ, so the comparisons below tell them apart
    expect(lightPage).toBeDefined();
    expect(darkPage).not.toBe(lightPage);
    expect({
      'a dark subtree of a light page': computed(page(undefined, 'dark'), token, LIGHT_SCREEN),
      'a light subtree of a dark page': computed(page('dark', 'light'), token, LIGHT_SCREEN),
      'a system subtree of a light page, the system preferring dark': computed(page(undefined, 'system'), token, DARK_SCREEN),
      'a system subtree of a dark page, the system preferring light': computed(page('dark', 'system'), token, LIGHT_SCREEN),
      'a system page, the system preferring dark': computed(page('system'), token, DARK_SCREEN),
    }).toEqual({
      'a dark subtree of a light page': darkPage,
      'a light subtree of a dark page': lightPage,
      'a system subtree of a light page, the system preferring dark': darkPage,
      'a system subtree of a dark page, the system preferring light': lightPage,
      'a system page, the system preferring dark': darkPage,
    });
  });
});

describe('motion tokens', () => {
  /** A stylesheet without its comments and its `@theme { ... }` blocks: the rules a browser reads. */
  function plainRules(css: string): string {
    let out = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (let at = out.indexOf('@theme'); at > -1; at = out.indexOf('@theme')) {
      let depth = 0;
      let end = out.indexOf('{', at);
      for (; end < out.length; end++) {
        if (out[end] === '{') depth++;
        if (out[end] === '}' && --depth === 0) break;
      }
      out = out.slice(0, at) + out.slice(end + 1);
    }
    return out;
  }

  it('declares the 250ms duration from before the set in @theme only, so a build emits it only for a class that reads it', () => {
    // 250ms from before the motion set, and read by nothing: no plain rule declares it, as before
    // the set existed, when neither stylesheet emitted it. @theme keeps it, for its utility class.
    // Neither its name nor its class is written out whole in this file, only put together here:
    // the Tailwind builds (ui.css, and the e2e pages' own build) scan the repository, and declare
    // a theme variable whose name, or whose utility class, they find in a file.
    const name = ['--transition-duration', 'regular'].join('-');
    expect(themeTokens.get(name.slice(2))).toBe('250ms');
    const sources = ['tokens.css', 'rules.css', 'vars.css', '../index.css'];
    const declaring = sources.filter(file => {
      const css = fs.readFileSync(path.resolve(__dirname, '../css', file), 'utf-8');
      return new RegExp(`${name}\\s*:`).test(plainRules(css));
    });
    expect(declaring).toEqual([]);
  });
});

/**
 * Text on a fill has to keep WCAG AA contrast (4.5:1) against that fill, in both schemes.
 * 1.6.1 shipped a light 100-level tint on the accent and danger fills and gray-200 on the
 * tertiary fill, which sat at 3.8 to 3.9:1.
 */
describe('filled text contrast', () => {
  const APPEARANCES = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'danger', 'warning', 'info'];
  const pairs = declarations(rule([...DARK, ...LIGHT])!.body);

  /** A token's color in one scheme: its light-dark() side when it is paired, else its @theme value. */
  function schemeColor(name: string, scheme: 'light' | 'dark'): string {
    const [, light, dark] = pairs.get(name)?.match(/^light-dark\((.+), (.+)\)$/) ?? [];
    const value = scheme === 'dark' && dark ? dark : light ?? resolve(themeTokens.get(name));
    if (!value) throw new Error(`no value for --${name}`);
    return value;
  }

  /** Linear sRGB channels of a palette color (`#fff` or `oklch(L% C H)`), clipped to the gamut. */
  function linearRgb(color: string): number[] {
    if (color === '#fff') return [1, 1, 1];
    const match = color.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/);
    if (!match) throw new Error(`unsupported color: ${color}`);
    const lightness = Number(match[1]) / 100;
    const chroma = Number(match[2]);
    const hue = Number(match[3]) * Math.PI / 180;
    const a = chroma * Math.cos(hue);
    const b = chroma * Math.sin(hue);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ].map(channel => Math.min(1, Math.max(0, channel)));
  }

  function contrast(first: string, second: string): number {
    const luminance = (color: string) => {
      const [r, g, b] = linearRgb(color);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [high, low] = [luminance(first), luminance(second)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  }

  it('measures contrast the way WCAG defines it', () => {
    expect(contrast('#fff', 'oklch(0% 0 0)')).toBeCloseTo(21, 1);
    expect(contrast('#fff', '#fff')).toBe(1);
  });

  it.each(APPEARANCES.flatMap(appearance => [[appearance, 'light'], [appearance, 'dark']] as const))(
    'filled %s text reaches 4.5:1 on its fill in the %s scheme',
    (appearance, scheme) => {
      const text = schemeColor(`color-text-filled-${appearance}`, scheme);
      const fill = schemeColor(`color-bg-filled-${appearance}`, scheme);
      expect(contrast(text, fill)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
