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

/** A dark token is a light-dark() pair, so @supports must ask for that origin, or the value falls to `unset`. */

const CSS_DIR = path.resolve(__dirname, '../css');
const sources = fs.readdirSync(CSS_DIR).filter(file => file.endsWith('.css')).sort()
  .map(file => ({ file, root: postcss.parse(fs.readFileSync(path.join(CSS_DIR, file), 'utf-8')) }));

const declarations: { file: string; decl: Declaration }[] = [];
for (const { file, root } of sources) root.walkDecls(decl => { declarations.push({ file, decl }); });

/** Declared as a light-dark() pair, or reading one through var() at any distance. */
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

/** Every relative color, with its place, the conditions around it, and which origins can hold a pair. */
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

  // The invalid tone and the placeholder read --text-color, which can be a pair, so a test on `red` is not enough.
  it('tests a light-dark() origin wherever a relative color can take its origin from a light-dark() pair', () => {
    const open = uses
      .filter(use => use.pairOrigins.length > 0 && !requiresLightDarkOrigin(use.conditions))
      .map(use => `${use.where}: ${use.pairOrigins.map(o => `${o.fn}(from ${o.text}`).join(', ')} under ${use.guard}`);
    expect(open).toEqual([]);
  });

  // Their origin is one color an app sets, never a pair. Any other variable is checked above or named here.
  it('leaves out only the seed colors, whose origin is the one color an app sets', () => {
    const plainVarOrigins = new Set(uses.flatMap(use => use.origins)
      .filter(origin => origin.kind === 'var' && !canHoldPair(origin))
      .flatMap(origin => origin.kind === 'var' ? origin.vars : []));
    expect([...plainVarOrigins].sort()).toEqual(['--seed-accent', '--seed-danger', '--vane-seed']);
  });
});
