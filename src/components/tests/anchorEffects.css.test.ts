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
    const motion = blocks(supported, '@media (prefers-reduced-motion: no-preference)').join('\n');
    expect(motion).toContain('transition-property: top, right, bottom, left');
    const still = code(supported).replace(code(motion), '');
    expect(still).not.toMatch(/transition(-property)?:\s*(top|opacity)/);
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
        const cls = cssClass(radius[shape]);
        expect(supported).toContain(`.vane-segmented-control${cls} > :not(${cls})`);
      }
      expect(supported).toContain('.vane-segmented-control-item:not([data-disabled="true"])');
    });

    it('turns the anchor segment transparent, so the surface is drawn once', () => {
      expect(supported).toMatch(/anchor-name: --vane-segment;\s*background-color: transparent;\s*box-shadow: none;/);
    });
  });
});
