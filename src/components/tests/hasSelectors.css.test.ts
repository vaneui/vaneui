/** @jest-environment node */
import * as fs from 'fs';
import * as path from 'path';
import { transform, type Selector, type SelectorComponent } from 'lightningcss';
import postcss, { type Rule } from 'postcss';

/** A `:has()` on an unnamed compound that is not the subject makes Chromium restyle the page on nearly any change. */

const CSS_DIR = path.resolve(__dirname, '../css');

const isCombinator = (part: SelectorComponent) => part.type === 'combinator';

/** Not those of `:has()`, which may hold no other `:has()`. */
const innerSelectors = (part: SelectorComponent): Selector[] =>
  part.type === 'pseudo-class' && (part.kind === 'is' || part.kind === 'where' || part.kind === 'not') ? part.selectors : [];

function compoundsOf(selector: Selector): Selector[] {
  const compounds: Selector[] = [[]];
  for (const part of selector) {
    if (isCombinator(part)) compounds.push([]);
    else compounds[compounds.length - 1].push(part);
  }
  return compounds;
}

/** Named by a class, id, attribute or type, also when every branch of an `:is()` or `:where()` is. */
const isNamed = (compound: Selector): boolean => compound.some(part =>
  ['class', 'id', 'attribute', 'type'].includes(part.type)
  || (part.type === 'pseudo-class' && part.kind !== 'not' && innerSelectors(part).length > 0
    && innerSelectors(part).every(inner => isNamed(compoundsOf(inner).pop()!))));

/** What `named` and `followed` say of the compound around an `:is()` holds for the last compound inside it too. */
function hasUnnamedHas(selector: Selector, named = false, followed = false): boolean {
  const compounds = compoundsOf(selector);
  return compounds.some((compound, i) => {
    const last = i === compounds.length - 1;
    const compoundNamed = isNamed(compound) || (last && named);
    const compoundFollowed = !last || followed;
    return compound.some(part =>
      (part.type === 'pseudo-class' && part.kind === 'has' && compoundFollowed && !compoundNamed)
      || innerSelectors(part).some(inner => hasUnnamedHas(inner, compoundNamed, compoundFollowed)));
  });
}

function restylesThePage(selector: string): boolean {
  let parsed: Selector | undefined;
  transform({
    filename: 'selector.css',
    code: Buffer.from(`${selector} { color: red }`),
    visitor: { Selector: (found) => { parsed ??= found; } },
  });
  if (!parsed) throw new Error(`no selector read from ${selector}`);
  return hasUnnamedHas(parsed);
}

const lineOf = (rule: Rule, selector: string) => {
  const text = rule.raws.selector?.raw ?? rule.selector;
  return rule.source!.start!.line + text.slice(0, Math.max(0, text.indexOf(selector))).split('\n').length - 1;
};

const selectors: { where: string; selector: string }[] = [];
for (const file of fs.readdirSync(CSS_DIR).filter(name => name.endsWith('.css')).sort()) {
  postcss.parse(fs.readFileSync(path.join(CSS_DIR, file), 'utf-8')).walkRules(rule => {
    if (rule.parent?.type === 'atrule' && 'name' in rule.parent && /keyframes$/.test(String(rule.parent.name))) return;
    for (const selector of rule.selectors) selectors.push({ where: `${file}:${lineOf(rule, selector)}`, selector });
  });
}

describe('the detector', () => {
  it.each([
    ':has(> [data-a]) > *',
    ':is([data-a] *, :has(> [data-a]) > *):is(.b, .c)',
    ':has(> .a):hover .b',
    '*:has(.a) + .b',
    '.a :has(> .b) > .c',
    ':where(:has(> .a)) .b',
    ':not(:has(> .a)) > .b',
    ':not(.a):has(> .b) > .c',
    ':is(.a, :hover):has(> .b) > .c',
    '.a:not(:has(> .b) > .c)',
  ])('reports %s', selector => {
    expect(restylesThePage(selector)).toBe(true);
  });

  it.each([
    ':has(> .a)',
    ':has(> .a[data-b="c"])::before',
    '.a > :has(> .b)',
    '.a:has(> .b) > *',
    '[data-a]:has(.b) .c',
    '#a:has(.b) .c',
    'span:has(> .a) .b',
    ':is(.a, .b):has(> .c) > *',
    '.a:not(:has(> .b)) > .c',
    ':where(.a:not(:has(> .b))) > .c',
    ':is(.a, .b, .c):is([data-d] *, [data-d] ~ *, :has(~ [data-d]))',
  ])('leaves %s alone', selector => {
    expect(restylesThePage(selector)).toBe(false);
  });
});

describe('the stylesheets in src/components/css', () => {
  it('reads their selectors, :has() ones among them', () => {
    expect(selectors.map(({ where }) => where.split(':')[0])).toEqual(expect.arrayContaining(['rules.css', 'tokens.css']));
    expect(selectors.filter(({ selector }) => selector.includes(':has(')).length).toBeGreaterThan(0);
  });

  it('name a class, id, attribute or type on every compound with :has() that a combinator follows', () => {
    const found = selectors.filter(({ selector }) => restylesThePage(selector)).map(({ where, selector }) => `${where} ${selector}`);
    expect(found).toEqual([]);
  });
});
