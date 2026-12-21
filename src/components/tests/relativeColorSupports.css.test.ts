import * as fs from 'fs';
import * as path from 'path';
import postcss, { type Declaration, type Node } from 'postcss';
import {
  hasRelativeColor,
  relativeColorOrigins,
  requiresLightDarkOrigin,
  requiresRelativeColor,
  type Origin,
} from '../../../e2e/relative-colors';

/**
 * Relative colors (`oklch(from <origin> ...)`) sit behind @supports, so a browser without them keeps
 * the plain tokens. In a data-theme subtree every color token is a light-dark() pair, so a variable
 * that reads one (a field's --text-color) holds a pair too, and a relative color that takes it as
 * its origin reads `oklch(from light-dark(...) ...)`. caniuse lists relative colors as partial in
 * Chrome 123 to 130, Firefox 128 to 132 and Safari 17.5 to 17.6 (iOS 17.5 to 17.7), the versions
 * that have light-dark(); its note is about currentcolor and system colors, and a light-dark()
 * origin is not shown to work there. Such a browser passes a condition written with a plain origin
 * (`oklch(from red ...)`), and if it cannot read the pair, the property that uses the value is
 * invalid at computed time and falls back to `unset`: every placeholder of a dark field would turn
 * into the field's own text color (an empty field read as filled), and the danger line of an invalid
 * filled field would lose its tone. So the condition around such a rule asks for a light-dark()
 * origin rather than assume it works. No such engine runs here, so this reads the rules themselves;
 * e2e/relative-color-supports.spec.ts checks the built stylesheets in Chromium (both pipelines), Firefox and WebKit.
 */

const CSS_DIR = path.resolve(__dirname, '../css');
const sources = fs.readdirSync(CSS_DIR).filter(file => file.endsWith('.css')).sort()
  .map(file => ({ file, root: postcss.parse(fs.readFileSync(path.join(CSS_DIR, file), 'utf-8')) }));

const declarations: { file: string; decl: Declaration }[] = [];
for (const { file, root } of sources) root.walkDecls(decl => { declarations.push({ file, decl }); });

/** The custom properties that can hold a light-dark() pair: those declared as one somewhere (the
 *  scheme tokens on every data-theme element), and those that read one of them through var(),
 *  fallbacks included, at any distance (--text-color reads --app-text, which reads
 *  --color-text-primary). */
const holdsPair = (() => {
  const values = new Map<string, string[]>();
  for (const { decl } of declarations) {
    if (decl.prop.startsWith('--')) values.set(decl.prop, [...(values.get(decl.prop) ?? []), decl.value]);
  }
  const pair = new Set([...values].filter(([, list]) => list.some(value => /light-dark\(/i.test(value))).map(([name]) => name));
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, list] of values) {
      if (pair.has(name)) continue;
      if (list.some(value => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].some(m => pair.has(m[1])))) {
        pair.add(name);
        grew = true;
      }
    }
  }
  return pair;
})();

/** The @supports conditions around a node, outermost first, with the line each one opens on. */
function supportsAround(node: Node): { condition: string; line: number }[] {
  const out: { condition: string; line: number }[] = [];
  for (let at = node.parent; at; at = at.parent) {
    if (at.type === 'atrule' && 'name' in at && at.name === 'supports' && 'params' in at) {
      out.unshift({ condition: String(at.params), line: at.source?.start?.line ?? 0 });
    }
  }
  return out;
}

const canHoldPair = (origin: Origin) =>
  origin.kind === 'pair' || (origin.kind === 'var' && origin.vars.some(name => holdsPair.has(name)));

/** Every declaration that holds a relative color: where it is, the conditions around it, and its
 *  origins, those that can hold a light-dark() pair apart. */
const uses = declarations.filter(({ decl }) => hasRelativeColor(decl.value)).map(({ file, decl }) => {
  const around = supportsAround(decl);
  const origins = relativeColorOrigins(decl.value);
  return {
    where: `${file}:${decl.source?.start?.line} ${decl.prop}`,
    conditions: around.map(a => a.condition),
    guard: around.length ? around.map(a => `@supports ${a.condition} (${file}:${a.line})`).join(' in ') : 'no @supports',
    origins,
    pairOrigins: origins.filter(canHoldPair),
  };
});

describe('relative colors and the @supports conditions around them', () => {
  it('finds the relative colors, and reads a light-dark() pair through --text-color as a field does in a data-theme subtree', () => {
    expect(uses.length).toBeGreaterThan(0);
    expect(holdsPair.has('--color-text-primary')).toBe(true);
    expect(holdsPair.has('--text-color')).toBe(true);
    // the origins that can hold one include the field's text color
    expect(uses.flatMap(use => use.pairOrigins).flatMap(origin => origin.kind === 'var' ? origin.vars : [])).toContain('--text-color');
  });

  it('puts every relative color under an @supports condition that a browser without relative colors fails', () => {
    const unguarded = uses.filter(use => !requiresRelativeColor(use.conditions)).map(use => `${use.where}: ${use.guard}`);
    expect(unguarded).toEqual([]);
  });

  it('keeps var() out of every condition that tests a relative color: a test with var() passes in every browser', () => {
    const withVar: string[] = [];
    for (const { file, root } of sources) {
      root.walkAtRules('supports', rule => {
        if (hasRelativeColor(rule.params) && /var\(/i.test(rule.params)) withVar.push(`${file}:${rule.source?.start?.line} @supports ${rule.params}`);
      });
    }
    expect(withVar).toEqual([]);
  });

  // Fails before the fix: the filled invalid danger tone (`oklch(from var(--text-color) ...)`) and
  // the placeholder clamp (`color(from var(--text-color) srgb ...)`) take a field's text color, a
  // light-dark() pair in a data-theme subtree, under conditions that test only `red` as the origin.
  it('tests a light-dark() origin wherever a relative color can take its origin from a light-dark() pair', () => {
    const open = uses
      .filter(use => use.pairOrigins.length > 0 && !requiresLightDarkOrigin(use.conditions))
      .map(use => `${use.where}: ${use.pairOrigins.map(o => `${o.fn}(from ${o.text}`).join(', ')} under ${use.guard}`);
    expect(open).toEqual([]);
  });

  // The seed colors are left out of the check above on purpose: their origin is the value an app
  // sets (--seed-accent and the others, read as --vane-seed on the element), one color, as the docs
  // ask ("one colour derives the whole palette ... no data-theme pair is needed"), and the library
  // never declares a pair there. A relative color from any other variable that cannot hold a pair is
  // a new case: it fails here until it is either checked above or named in this list with a reason.
  it('leaves out only the seed colors, whose origin is the one color an app sets', () => {
    const plainVarOrigins = new Set(uses.flatMap(use => use.origins)
      .filter(origin => origin.kind === 'var' && !canHoldPair(origin))
      .flatMap(origin => origin.kind === 'var' ? origin.vars : []));
    expect([...plainVarOrigins].sort()).toEqual(['--seed-accent', '--seed-danger', '--vane-seed']);
  });
});
