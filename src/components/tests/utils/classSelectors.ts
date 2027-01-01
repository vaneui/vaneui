import postcss, { type AtRule, type Container, type Rule } from 'postcss';
import { transform, type Selector, type SelectorComponent } from 'lightningcss';

/** What the selectors of a stylesheet ask of an element's class list, read without a browser. */

/** One element in a selector: `.vane-card.truncate` in `.vane-card.truncate > .vane-img`. */
export type Compound = { readonly parts: readonly SelectorComponent[]; readonly key: string; readonly selector: string };

/** True, false, or what is left of it that the class list does not say. */
type Answer = boolean | string;

/** The classes an element has. A class that is not known stays a question. */
export type ClassList = { readonly classes: readonly string[]; readonly isKnown: (cls: string) => boolean };

const isInUtilities = (rule: Rule): boolean => {
  for (let parent = rule.parent as Container | undefined; parent && parent.type !== 'root'; parent = parent.parent as Container | undefined) {
    if (parent.type === 'atrule' && (parent as AtRule).name === 'layer' && (parent as AtRule).params === 'utilities') return true;
  }
  return false;
};

const nestedSelectors = (part: SelectorComponent): readonly Selector[] =>
  (part.type === 'pseudo-class' && ['is', 'where', 'not', 'has'].includes(part.kind) && 'selectors' in part ? part.selectors as Selector[] : []);

const splitCompounds = (selector: Selector): SelectorComponent[][] => {
  const compounds: SelectorComponent[][] = [[]];
  for (const part of selector) {
    if (part.type === 'combinator') compounds.push([]);
    else compounds[compounds.length - 1].push(part);
  }
  return compounds;
};

/** A class that is no component's own, or a part of the class attribute. */
const ASKS_FOR_A_CLASS = /"type":"class","name":"(?!vane-(?!fallback:))|"name":"class"/;

/** Once each, every element that a selector outside the utilities layer asks for a class an app can take out. */
export function compoundsOf(css: string): Compound[] {
  const written = new Set<string>();
  postcss.parse(css).walkRules((rule) => {
    const isKeyframe = rule.parent?.type === 'atrule' && /keyframes$/.test((rule.parent as AtRule).name);
    if (!isKeyframe && !isInUtilities(rule)) rule.selectors.forEach(selector => written.add(selector));
  });
  const found = new Map<string, Compound>();
  for (const selector of written) {
    const addAll = (list: readonly Selector[], isSameElement: boolean) => {
      for (const inner of list) {
        splitCompounds(inner).forEach((parts, i, all) => {
          const key = JSON.stringify(parts);
          const isPartOfAnother = isSameElement && i === all.length - 1;
          if (!isPartOfAnother && ASKS_FOR_A_CLASS.test(key) && !found.has(key)) found.set(key, { parts, key, selector });
          for (const part of parts) addAll(nestedSelectors(part), !(part.type === 'pseudo-class' && part.kind === 'has'));
        });
      }
    };
    transform({
      filename: 'selector.css',
      code: Buffer.from(`${selector}{color:red}`),
      visitor: { Rule: { style: (rule) => { addAll(rule.value.selectors, false); } } },
    });
  }
  return [...found.values()];
}

const OPERATORS: Record<string, (classes: string, value: string) => boolean> = {
  equal: (classes, value) => classes === value,
  includes: (classes, value) => classes.split(' ').includes(value),
  prefix: (classes, value) => classes.startsWith(value),
  suffix: (classes, value) => classes.endsWith(value),
  substring: (classes, value) => classes.includes(value),
};

function matchesSelector(selector: Selector, list: ClassList): Answer {
  const compounds = splitCompounds(selector);
  const own = matches(compounds[compounds.length - 1], list);
  if (own === false || compounds.length === 1) return own;
  return `${JSON.stringify(compounds.slice(0, -1))} ${own}`;
}

/** Whether one of the selectors fits. */
function matchesAny(selectors: readonly Selector[], list: ClassList): Answer {
  const answers = selectors.map(selector => matchesSelector(selector, list));
  if (answers.includes(true)) return true;
  const open = [...new Set(answers.filter(answer => answer !== false))].sort();
  return open.length === 0 ? false : open.join(' or ');
}

function matchesPart(part: SelectorComponent, list: ClassList): Answer {
  if (part.type === 'class') {
    return list.isKnown(part.name) ? list.classes.includes(part.name) : `.${part.name}`;
  }
  if (part.type === 'attribute' && part.name === 'class' && part.operation) {
    return OPERATORS[part.operation.operator](list.classes.join(' '), part.operation.value);
  }
  if (part.type === 'pseudo-class' && (part.kind === 'is' || part.kind === 'where')) {
    return matchesAny(nestedSelectors(part), list);
  }
  if (part.type === 'pseudo-class' && part.kind === 'not') {
    const answer = matchesAny(nestedSelectors(part), list);
    return typeof answer === 'boolean' ? !answer : `not (${answer})`;
  }
  return JSON.stringify(part);
}

/** Whether an element with these classes fits, or what else it has to be. Two equal answers match the same elements. */
export function matches(parts: readonly SelectorComponent[], list: ClassList): Answer {
  const answers = parts.map(part => matchesPart(part, list));
  if (answers.includes(false)) return false;
  const open = [...new Set(answers.filter(answer => answer !== true))].sort();
  return open.length === 0 ? true : open.join(' and ');
}
