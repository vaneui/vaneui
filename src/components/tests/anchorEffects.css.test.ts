import * as fs from 'fs';
import * as path from 'path';
import { ComponentKeys } from '../ui/props/keys';
import { RadiusClassMapper } from '../ui/theme/layout/radiusClassMapper';

/**
 * The effects drawn with CSS anchor positioning live in rules.css, inside
 * `@supports (anchor-name: --a)`, so a browser without anchor positioning keeps the plain look.
 * e2e/anchor-effects.spec.ts checks how they render; this checks the rules themselves.
 */

const css = fs.readFileSync(path.resolve(__dirname, '../css/rules.css'), 'utf-8');

/** The body of every block that opens with `prelude {`, found by matching braces */
function blocks(source: string, prelude: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf(`${prelude} {`, from);
    if (start < 0) return out;
    let depth = 0;
    let i = source.indexOf('{', start);
    const open = i;
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++;
      else if (source[i] === '}' && --depth === 0) break;
    }
    out.push(source.slice(open + 1, i));
    from = i;
  }
}

const supported = blocks(css, '@supports (anchor-name: --a)').join('\n');
const outside = (() => {
  let rest = css;
  for (const body of blocks(css, '@supports (anchor-name: --a)')) rest = rest.replace(body, '');
  return rest;
})();
/** CSS without comments, so a word in a comment does not count as a declaration */
const code = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '');
const cssClass = (name: string) => `.${name.replace(/[()]/g, c => `\\${c}`)}`;

describe('anchor-positioned effects in rules.css', () => {
  it('puts every anchor declaration inside @supports (anchor-name: --a)', () => {
    expect(supported).not.toBe('');
    for (const property of ['anchor-name:', 'anchor-scope:', 'position-anchor:', 'anchor(']) {
      expect(code(supported)).toContain(property);
    }
    // the Popup's own anchoring is written by its script; the stylesheet adds no other anchors
    expect(code(outside)).not.toMatch(/anchor-scope:|position-anchor:\s*--vane-segment/);
  });

  it('only moves the indicators when the user has not asked for reduced motion', () => {
    const motion = blocks(supported, '@media (prefers-reduced-motion: no-preference)');
    expect(motion.length).toBeGreaterThanOrEqual(2);
    for (const body of motion) expect(body).toContain('transition-property: top, right, bottom, left');
    let still = supported;
    for (const body of motion) still = still.replace(body, '');
    expect(code(still)).not.toMatch(/transition(-[a-z]+)?:/);
  });

  describe('SegmentedControl sliding indicator', () => {
    it('scopes the anchor name to its control', () => {
      expect(supported).toMatch(/\.vane-segmented-control \{[^}]*anchor-scope: --vane-segment;/);
      expect(supported).toMatch(/position-anchor: --vane-segment;/);
      expect(supported).toMatch(/anchor-name: --vane-segment;/);
    });

    it('is not drawn on a skeleton', () => {
      expect(supported).toContain('.vane-segmented-control:not([data-skeleton], [data-skeleton] *)::before');
    });

    it('leaves every segment that differs from its control to paint itself', () => {
      for (const appearance of ComponentKeys.appearance) {
        expect(supported).toContain(`.vane-segmented-control[data-appearance="${appearance}"] > :not([data-appearance="${appearance}"])`);
      }
      for (const variant of ComponentKeys.variant) {
        expect(supported).toContain(`.vane-segmented-control[data-variant="${variant}"] > :not([data-variant="${variant}"])`);
      }
      for (const size of ComponentKeys.size) {
        expect(supported).toContain(`.vane-segmented-control[data-size="${size}"] > :not([data-size="${size}"])`);
      }
      const radius = new RadiusClassMapper() as unknown as Record<string, string>;
      for (const shape of ComponentKeys.shape) {
        // the radius utility of the shape (squircle also carries its vane-squircle marker)
        const cls = cssClass(radius[shape].split(' ').find(c => c.startsWith('rounded-'))!);
        expect(supported).toContain(`.vane-segmented-control${cls} > :not(${cls})`);
      }
      // a segment disabled by its prop, or natively (a disabled fieldset), paints itself too
      expect(supported).toContain('.vane-segmented-control-item:not([data-disabled="true"], :has(> :disabled))');
    });

    it('turns the anchor segment transparent, so the surface is drawn once', () => {
      expect(supported).toMatch(/anchor-name: --vane-segment;\s*background-color: transparent;\s*box-shadow: none;/);
    });
  });

  describe('glide pill', () => {
    it('scopes both anchor names to the container, which isolates the pill below the links', () => {
      expect(supported).toMatch(/\.vane-glide:not\(\[data-skeleton\], \[data-skeleton\] \*\) \{[^}]*position: relative;[^}]*isolation: isolate;[^}]*anchor-scope: --vane-glide, --vane-glide-pill;/);
    });

    it('names the hovered link, else the focused one, else the current or selected one', () => {
      expect(supported).toContain('.vane-glide > .vane-nav-link:hover,');
      expect(supported).toContain('> .vane-nav-link:not([data-disabled="true"]):focus-visible');
      expect(supported).toContain('> .vane-nav-link:is([aria-current="page"], [aria-selected="true"])');
      expect(supported).toMatch(/--vane-anchor-name: --vane-glide;\s*anchor-name: --vane-glide;/);
    });

    it('moves an unpainted box and paints the target link\'s own tint on it, below the link', () => {
      expect(supported).toMatch(/position-anchor: --vane-glide;[^}]*anchor-name: --vane-glide-pill;/);
      expect(supported).toMatch(/position-anchor: --vane-glide-pill;[^}]*z-index: -1;[^}]*border-radius: inherit;/);
      expect(supported).toContain('background-color: var(--bg-hover-color);');
      expect(supported).toContain('background-color: var(--bg-active-color);');
    });

    it('clears the links\' own tints in an unlayered rule, which outranks the hover utility', () => {
      const unlayered = outside.slice(outside.lastIndexOf('/* GLIDE'));
      expect(unlayered).toMatch(/@property --vane-anchor-name \{\s*syntax: "\*";\s*inherits: false;\s*\}/);
      // the unlayered block is outside every @layer
      const layered = blocks(css, '@layer components').join('\n');
      expect(layered).not.toContain('@property --vane-anchor-name');
      const clear = blocks(css, '@supports (anchor-name: --a)').find(body => body.includes(':is(:hover, [data-active], [aria-selected="true"])'));
      expect(clear).toMatch(/background-color: transparent;/);
      expect(layered).not.toContain(':is(:hover, [data-active], [aria-selected="true"])');
    });
  });
});
