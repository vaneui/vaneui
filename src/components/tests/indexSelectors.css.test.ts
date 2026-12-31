/** @jest-environment node */
import * as fs from 'fs';
import * as path from 'path';
import postcss, { type AtRule, type Rule } from 'postcss';
import { type Selector } from 'postcss-selector-parser';
import { indexSelectors } from '../../../scripts/indexSelectorsTransform';
import { stripComments, transform as scopePreflight } from '../../../scripts/scopePreflightTransform';
import { APP_BUILDS, tailwindBuild } from './utils/appBuild';
import {
  compare, couldBeFiledByClass, filedUnder, hidesAnAncestor, lostInOlderBrowsers, namesAnAncestor, parseList, readWithout, subjectOf,
} from './utils/selectorMeaning';

/** The step on every rule of the library's own CSS: the same elements, with the same weight, found sooner. */

const CSS_DIR = path.resolve(__dirname, '../css');
const SHEETS: Record<string, string> = {
  'rules.css': fs.readFileSync(path.join(CSS_DIR, 'rules.css'), 'utf8'),
  'tokens.css': fs.readFileSync(path.join(CSS_DIR, 'tokens.css'), 'utf8'),
  'the scoped preflight': scopePreflight(stripComments(fs.readFileSync(require.resolve('tailwindcss/preflight.css'), 'utf8'))),
};

const isStep = (rule: Rule) => rule.parent?.type === 'atrule' && /keyframes$/i.test((rule.parent as AtRule).name);

function rulesOf(css: string): Rule[] {
  const rules: Rule[] = [];
  postcss.parse(css).walkRules(rule => { if (!isStep(rule)) rules.push(rule); });
  return rules;
}

/** Everything of a sheet but the selectors of its rules. */
function withoutSelectors(css: string): string[] {
  const lines: string[] = [];
  postcss.parse(css).walk(node => {
    if (node.type === 'atrule') lines.push(`@${node.name} ${node.params}`);
    else if (node.type === 'decl') lines.push(`${node.prop}: ${node.value}${node.important ? ' !important' : ''}`);
    else if (node.type === 'rule') lines.push(isStep(node) ? node.selector : 'a rule');
  });
  return lines;
}

const short = (text: string) => (text.length > 160 ? `${text.slice(0, 160)}...` : text);

describe.each(Object.keys(SHEETS))('the selectors of %s after the step', name => {
  let before: Rule[] = [];
  let after: Rule[] = [];
  let changed: { was: Rule; is: Rule }[] = [];

  beforeAll(() => {
    before = rulesOf(SHEETS[name]);
    after = rulesOf(indexSelectors(SHEETS[name]));
    changed = before.map((was, i) => ({ was, is: after[i] })).filter(({ was, is }) => was.selector !== is?.selector);
  });

  it('leave every rule, layer, condition and declaration in its place', () => {
    expect(before.length).toBeGreaterThan(10);
    expect(withoutSelectors(indexSelectors(SHEETS[name]))).toEqual(withoutSelectors(SHEETS[name]));
  });

  it('match the same elements with the same weight', () => {
    const unread: string[] = [];
    const differences: string[] = [];
    for (const { was, is } of changed) {
      const { matched, difference } = compare(parseList(was.selector), parseList(is.selector));
      if (difference) differences.push(`${short(was.selector)}\n  ${difference}`);
      else if (matched < was.selectors.length) unread.push(short(was.selector));
    }
    expect(differences).toEqual([]);
    expect(unread).toEqual([]);
  });

  it('match the same in a browser that does not know one of their pseudo-classes', () => {
    const differences: string[] = [];
    for (const { was, is } of changed) {
      const names = new Set(was.selector.match(/(?<![\\:]):[a-z-]+/g)?.filter(pseudo => !/^:(is|where|not|has)$/.test(pseudo)));
      for (const unknown of names) {
        const [then, now] = [was, is].map(rule => readWithout(unknown, parseList(rule.selector)));
        const [from, to] = then.length ? [then, now] : [now, then];
        const { difference } = compare(from, to, { weights: false });
        if (difference) differences.push(`without ${unknown}, ${short(was.selector)}\n  ${difference}`);
      }
    }
    expect(differences).toEqual([]);
  });

  it('are filed by a class wherever an alternative names one', () => {
    const slow = after.flatMap(rule => parseList(rule.selector)).filter(couldBeFiledByClass).map(String).map(short);
    expect(slow).toEqual([]);
  });

  it('stay as they were written where a class, an attribute or a type files them already', () => {
    const settled = (selector: Selector) =>
      filedUnder(selector) !== 'everything' && !couldBeFiledByClass(selector) && !hidesAnAncestor(selector);
    const rewritten = changed.filter(({ was }) => parseList(was.selector).every(settled)).map(({ was }) => short(was.selector));
    expect(rewritten).toEqual([]);
  });

  it('name an ancestor before the element, not in an :is() on it', () => {
    const topLevel = after.filter(rule => rule.parent?.type !== 'rule');
    expect(topLevel.flatMap(rule => parseList(rule.selector)).filter(hidesAnAncestor).map(String).map(short)).toEqual([]);
  });

  it('are written out once: the step changes nothing on its own output', () => {
    const once = indexSelectors(SHEETS[name]);
    expect(indexSelectors(once)).toBe(once);
  });
});

it('writes out many rules of rules.css, so that the checks above compare something', () => {
  const [before, after] = [SHEETS['rules.css'], indexSelectors(SHEETS['rules.css'])].map(rulesOf);
  expect(before.filter((rule, i) => rule.selector !== after[i].selector).length).toBeGreaterThan(100);
});

describe('an app builds the library\'s CSS once more, for its own browsers', () => {
  let before = '';
  let after = '';

  beforeAll(() => {
    before = tailwindBuild(Object.values(SHEETS).join('\n'));
    after = indexSelectors(before);
  });

  it.each(Object.keys(APP_BUILDS))('with %s: one that does not know a pseudo-class still styles all it styled before the step', name => {
    const [then, now] = [before, after].map(APP_BUILDS[name]);
    expect(rulesOf(then).length).toBeGreaterThan(900);
    expect(lostInOlderBrowsers(then, now)).toEqual([]);
  });
});

describe('the rules the step cannot help, as they are written in the source', () => {
  /** The box components of SKELETON, which turn into solid shapes. */
  const boxes = () => {
    const fill = rulesOf(SHEETS['rules.css']).find(rule =>
      /^:is\(\.vane-button,/.test(rule.selector) && rule.nodes.some(node => node.type === 'decl' && node.value === 'var(--vane-skeleton-fill)'));
    return fill!.selectors[0].match(/^:is\(([^()]*)\)/)![1];
  };

  it('name an ancestor when their subject names nothing, so that a page without it skips them', () => {
    const inAnother = (selector: Selector) => selector.nodes.some(node => node.type === 'combinator' && /^( |>)$/.test(node.value));
    const slow = Object.values(SHEETS).map(indexSelectors).flatMap(rulesOf).filter(rule => rule.parent?.type !== 'rule')
      .flatMap(rule => parseList(rule.selector))
      .filter(selector => filedUnder(selector) === 'everything' && inAnother(selector) && !namesAnAncestor(selector));
    expect(slow.map(String).map(short)).toEqual([]);
  });

  const holds = (rule: Rule, prop: string, value: string) =>
    rule.nodes.some(node => node.type === 'decl' && node.prop === prop && node.value === value);
  /** The rules that style everything inside an element with this declaration. */
  const forAllInside = (prop: string, value: string) => rulesOf(SHEETS['rules.css']).filter(rule => holds(rule, prop, value))
    .flatMap(rule => parseList(rule.selector))
    .filter(selector => subjectOf(selector).every(node => node.type === 'universal') && !String(selector).includes('~'));
  const expectSame = (meant: string, written: Selector[]) => {
    const { matched, difference } = compare(parseList(meant), written);
    expect({ matched: matched > 20, difference }).toEqual({ matched: true, difference: undefined });
  };

  it('hide all that a skeleton box or drawing holds, with the weight of one class and one attribute', () => {
    expectSame(`:is(${boxes()}, svg):is([data-skeleton], [data-skeleton] *) *`, forAllInside('visibility', 'hidden'));
  });

  it('give all that a marked item holds its text color in forced colors, with the weight of the item', () => {
    const marked = rulesOf(SHEETS['rules.css']).find(rule => holds(rule, 'color', 'HighlightText') && holds(rule, 'forced-color-adjust', 'none'));
    expectSame(`:is(${marked!.selector}) *`, forAllInside('color', 'inherit'));
  });
});
