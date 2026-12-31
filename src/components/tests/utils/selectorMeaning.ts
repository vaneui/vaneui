import postcss, { type Rule } from 'postcss';
import parser, { type Node, type Selector } from 'postcss-selector-parser';

/** What a selector means: which elements it matches, with what weight, and where the browser looks for them. */

export type Weight = [ids: number, classes: number, types: number];

/** Without its comments and the spaces that say nothing, so that equal selectors have equal text. */
export const parseList = (list: string): Selector[] => parser().astSync(list, { lossless: false }).nodes;

/** The selectors of each rule of a sheet, a nested rule with the one around it written in, as the browser reads it. */
export function selectorsIn(css: string): string[] {
  const read = (rule: Rule): string => {
    let around = rule.parent;
    while (around && around.type !== 'rule') around = around.parent as typeof around;
    if (!around) return rule.selector;
    const parent = `:is(${read(around as Rule)})`;
    return rule.selectors.map(one => (/(?<!\\)&/.test(one) ? one.replace(/(?<!\\)&/g, parent) : `${parent} ${one}`)).join(', ');
  };
  const lists: string[] = [];
  postcss.parse(css).walkRules(rule => { lists.push(read(rule)); });
  return lists;
}

const isPseudo = (node: Node): node is parser.Pseudo => node.type === 'pseudo';
const nameOf = (node: Node) => (isPseudo(node) ? node.value.toLowerCase() : '');
const isPseudoElement = (node: Node) => /^(::.+|:(before|after|first-line|first-letter))$/.test(nameOf(node));
const isChoice = (node: Node) => [':is', ':where'].includes(nameOf(node));
/** The selectors between the parentheses of a pseudo-class. */
const listIn = (node: Node): Selector[] => (isPseudo(node) ? node.nodes : []);

const heavier = (a: Weight, b: Weight) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const heaviest = (weights: Weight[]): Weight => weights.sort(heavier).pop() ?? [0, 0, 0];

export function weightOf(selector: Selector): Weight {
  const total: Weight = [0, 0, 0];
  const add = (weight: Weight) => weight.forEach((count, i) => { total[i] += count; });
  for (const node of selector.nodes) {
    if (node.type === 'id') add([1, 0, 0]);
    else if (node.type === 'class' || node.type === 'attribute') add([0, 1, 0]);
    else if (node.type === 'tag' || isPseudoElement(node)) add([0, 0, 1]);
    else if (isPseudo(node) && nameOf(node) !== ':where') {
      if ([':is', ':not', ':has'].includes(nameOf(node))) add(heaviest(node.nodes.map(weightOf)));
      else add([0, 1, 0]);
    }
  }
  return total;
}

type Compound = { combinator: string; nodes: Node[] };

const COMPOUNDS = new WeakMap<Selector, Compound[]>();

/** Each with the combinator before it, which is empty on the first one. */
function compoundsOf(selector: Selector): Compound[] {
  const known = COMPOUNDS.get(selector);
  if (known) return known;
  const compounds: Compound[] = [{ combinator: '', nodes: [] }];
  for (const node of selector.nodes) {
    if (node.type !== 'combinator') compounds[compounds.length - 1].nodes.push(node);
    else if (selector.first === node) compounds[0].combinator = node.value.trim() || ' ';
    else compounds.push({ combinator: node.value.trim() || ' ', nodes: [] });
  }
  COMPOUNDS.set(selector, compounds);
  return compounds;
}

export const subjectOf = (selector: Selector): Node[] => compoundsOf(selector).slice(-1)[0].nodes;

export type Filed = 'id' | 'class' | 'attribute' | 'tag' | 'state' | 'everything';
const FILES: Filed[] = ['id', 'class', 'attribute', 'tag', 'state', 'everything'];
/** Those the browser keeps a list of its own for. */
const FILED_STATES = [':root', ':host', ':focus', ':focus-visible', ':link', ':visited', ':any-link', '::placeholder', '::selection'];

/** What an element must have for the browser to try the rule on it at all; `everything` means it always does. */
export function filedUnder(selector: Selector): Filed {
  const found = subjectOf(selector).map((node): Filed => {
    if (node.type === 'id' || node.type === 'class' || node.type === 'attribute' || node.type === 'tag') return node.type;
    if (isChoice(node) && listIn(node).length === 1) return filedUnder(listIn(node)[0]);
    return FILED_STATES.includes(nameOf(node)) ? 'state' : 'everything';
  });
  return FILES.find(file => found.includes(file)) ?? 'everything';
}

const isNamedByClass = (selector: Selector) => ['id', 'class'].includes(filedUnder(selector));

/** Whether one of the alternatives in the subject, at any depth, names a class or an id. */
const offersClass = (selector: Selector): boolean =>
  isNamedByClass(selector) || subjectOf(selector).some(node => isChoice(node) && listIn(node).some(offersClass));

/** Written out, an alternative of this selector would be tried on fewer elements. */
export const couldBeFiledByClass = (selector: Selector): boolean => !isNamedByClass(selector) && offersClass(selector);

/** Names an ancestor outside every list, so that the browser drops the rule where the page has no such ancestor. */
export function namesAnAncestor(selector: Selector): boolean {
  const compounds = compoundsOf(selector);
  return compounds.some(({ nodes }, i) => compounds.slice(i + 1).some(({ combinator }) => /^[ >]$/.test(combinator))
    && nodes.some(node => ['id', 'class', 'attribute', 'tag'].includes(node.type)));
}

/** Plain parts are known to every browser. */
const isPlain = (selector: Selector): boolean =>
  selector.nodes.every(node => ['id', 'class', 'attribute', 'tag', 'universal', 'combinator'].includes(node.type));

/** `S:is(A B)` with nothing before it: the ancestor sits where the browser does not look first. */
export const hidesAnAncestor = (selector: Selector): boolean => compoundsOf(selector).length === 1
  && selector.nodes.some(node => nameOf(node) === ':is' && listIn(node).length === 1
    && isPlain(listIn(node)[0]) && compoundsOf(listIn(node)[0]).length > 1);

/** An element of a small tree. Everything but its type is a mark: a class, an id, an attribute or a state. */
export interface El { tag: string; marks: Set<string>; parent?: El; children: El[] }

const MARKS = new WeakMap<Node, string>();
function markOf(node: Node): string {
  const mark = MARKS.get(node) ?? String(node).trim().replace(/["']/g, '');
  MARKS.set(node, mark);
  return mark;
}

const ancestorsOf = (el: El): El[] => (el.parent ? [el.parent, ...ancestorsOf(el.parent)] : []);
const insideOf = (el: El): El[] => el.children.flatMap(child => [child, ...insideOf(child)]);
const siblingsOf = (el: El) => el.parent?.children ?? [el];
const beforeIt = (el: El) => siblingsOf(el).slice(0, siblingsOf(el).indexOf(el)).reverse();
const afterIt = (el: El) => siblingsOf(el).slice(siblingsOf(el).indexOf(el) + 1);

const LEFT: Record<string, (el: El) => El[]> = {
  ' ': ancestorsOf, '>': el => ancestorsOf(el).slice(0, 1), '~': beforeIt, '+': el => beforeIt(el).slice(0, 1),
};
const RIGHT: Record<string, (el: El) => El[]> = {
  ' ': insideOf, '>': el => el.children, '~': afterIt, '+': el => afterIt(el).slice(0, 1),
};

const fits = (el: El, nodes: Node[]): boolean => nodes.every(node => {
  if (node.type === 'universal' || node.type === 'comment') return true;
  if (node.type === 'tag') return el.tag === node.value;
  if (isChoice(node)) return listIn(node).some(inner => matches(el, inner));
  if (nameOf(node) === ':not') return !listIn(node).some(inner => matches(el, inner));
  if (nameOf(node) === ':has') return listIn(node).some(inner => hasInside(el, compoundsOf(inner)));
  return el.marks.has(markOf(node));
});

const matchesUpTo = (el: El, compounds: Compound[], last: number): boolean => fits(el, compounds[last].nodes)
  && (last === 0 || LEFT[compounds[last].combinator](el).some(other => matchesUpTo(other, compounds, last - 1)));

const hasInside = (el: El, [first, ...rest]: Compound[]): boolean =>
  !first || RIGHT[first.combinator || ' '](el).some(other => fits(other, first.nodes) && hasInside(other, rest));

export function matches(el: El, selector: Selector): boolean {
  const compounds = compoundsOf(selector);
  return matchesUpTo(el, compounds, compounds.length - 1);
}

/** The list a browser reads that does not know one pseudo-class: `:is()` drops an alternative, a list drops the rule. */
export function readWithout(unknown: string, list: Selector[]): Selector[] {
  const read = (selector: Selector): Selector | undefined => {
    const copy = selector.clone() as Selector;
    for (const node of copy.nodes) {
      if (nameOf(node) === unknown) return undefined;
      if (!isPseudo(node) || !node.nodes.length) continue;
      const inner = node.nodes.map(read);
      if (!isChoice(node) && inner.includes(undefined)) return undefined;
      node.nodes = inner.filter(one => one !== undefined);
    }
    return copy;
  };
  const selectors = list.map(read);
  return selectors.includes(undefined) ? [] : selectors.filter(one => one !== undefined);
}

type Aimed = { part: string; selector: Selector; weight: Weight };

/** The pseudo-element it styles apart from the element it matches. */
function aim(selector: Selector): Aimed {
  const at = selector.nodes.findIndex(isPseudoElement);
  if (at < 0) return { part: '', selector, weight: weightOf(selector) };
  const element = selector.clone() as Selector;
  element.nodes = element.nodes.slice(0, at);
  const part = selector.nodes.slice(at).map(markOf).join('').replace(/^::?/, '::');
  return { part, selector: element, weight: weightOf(selector) };
}

/** What a rule with these selectors does to an element: the parts it styles, each with its weight. */
export function reading(list: Selector[]): (el: El) => string {
  const aimed = list.map(aim);
  return el => {
    const parts: Record<string, Weight> = {};
    for (const { part, selector, weight } of aimed) {
      if (matches(el, selector)) parts[part] = heaviest([weight, ...(parts[part] ? [parts[part]] : [])]);
    }
    return Object.keys(parts).sort().map(part => `${part || 'element'} (${parts[part].join(',')})`).join(' ');
  };
}

/** The same numbers on every run, from 0 up to `below`. */
export function dice(seed = 1): (below: number) => number {
  let state = seed;
  return below => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return (state >>> 16) % below;
  };
}
type Dice = ReturnType<typeof dice>;

const element = (parent?: El): El => ({ tag: '', marks: new Set(), parent, children: [] });
const parentOf = (el: El): El => {
  if (!el.parent) {
    el.parent = element();
    el.parent.children.push(el);
  }
  return el.parent;
};
const addBeside = (el: El, at: 0 | 1): El => {
  const siblings = parentOf(el).children;
  const added = element(el.parent);
  siblings.splice(siblings.indexOf(el) + at, 0, added);
  return added;
};
const addInside = (el: El): El => {
  el.children.push(element(el));
  return el.children[el.children.length - 1];
};

const toTheLeft = (el: El, combinator: string, roll: Dice): El => {
  if (combinator === ' ') return roll(2) ? parentOf(parentOf(el)) : parentOf(el);
  if (combinator === '>') return parentOf(el);
  const beside = addBeside(el, 0);
  return combinator === '~' && roll(2) ? addBeside(beside, 0) : beside;
};
const toTheRight = (el: El, combinator: string, roll: Dice): El => {
  if (combinator === '~' || combinator === '+') return addBeside(el, 1);
  return combinator === ' ' && roll(2) ? addInside(addInside(el)) : addInside(el);
};

/** Gives the element what the compound asks for; false when it already is something else. */
function dress(el: El, nodes: Node[], roll: Dice): boolean {
  return nodes.every(node => {
    if (node.type === 'universal' || node.type === 'comment' || nameOf(node) === ':not') return true;
    if (node.type === 'tag') return (el.tag ||= node.value) === node.value;
    const list = listIn(node);
    if (isChoice(node)) return list.length > 0 && build(el, list[roll(list.length)], roll);
    if (nameOf(node) === ':has') {
      let at = el;
      return compoundsOf(list[roll(list.length)]).every(({ combinator, nodes: inner }) => {
        at = toTheRight(at, combinator || ' ', roll);
        return dress(at, inner, roll);
      });
    }
    el.marks.add(markOf(node));
    return true;
  });
}

/** Builds the tree around `el` that the selector asks for, with one alternative of each list. */
function build(el: El, selector: Selector, roll: Dice): boolean {
  const compounds = compoundsOf(selector);
  let at = el;
  for (let i = compounds.length - 1; i >= 0; i--) {
    if (!dress(at, compounds[i].nodes, roll)) return false;
    if (i > 0) at = toTheLeft(at, compounds[i].combinator, roll);
  }
  return true;
}

const treeOf = (el: El): El[] => {
  const root = ancestorsOf(el).pop() ?? el;
  return [root, ...insideOf(root)];
};

const nodesIn = (selector: Selector): Node[] => {
  const nodes: Node[] = [];
  selector.walk(node => { nodes.push(node); });
  return nodes;
};

const waysToMatch = (list: Selector[]) => list.flatMap(nodesIn)
  .filter(node => isChoice(node) || nameOf(node) === ':has').reduce((ways, node) => ways + listIn(node).length, list.length);

/** Trees the selectors match, one alternative after another, and trees that nearly match. */
export function* treesFor(list: Selector[], roll: Dice): Generator<El[]> {
  const parts = list.flatMap(nodesIn);
  const marks = parts.filter(node => ['class', 'id', 'attribute'].includes(node.type)
    || (isPseudo(node) && listIn(node).length === 0 && !isPseudoElement(node))).map(markOf);
  const tags = ['i', ...parts.filter(node => node.type === 'tag').map(node => node.value ?? 'i')];
  const aimed = list.map(selector => aim(selector).selector);
  for (let i = 0; i < 6 * waysToMatch(list); i++) {
    const el = element();
    if (!build(el, aimed[i % aimed.length], roll)) continue;
    const tree = treeOf(el);
    yield tree;
    for (let change = 0; change < 2 && marks.length; change++) {
      const other = tree[roll(tree.length)];
      const mark = marks[roll(marks.length)];
      if (roll(8) === 0) other.tag = tags[roll(tags.length)];
      else if (!other.marks.delete(mark)) other.marks.add(mark);
      yield tree;
    }
  }
}

/** A selector and an element a page can hold: each state and each attribute is an attribute without a value. */
export type OnPage = { part: string; selector: string; weight: Weight };
export type Placed = { tag: string; classes: string[]; attributes: string[]; children: Placed[] };

const unescaped = (name: string) => name.replace(/\\(?:([0-9a-f]{1,6}) ?|(.))/gi, (_, hex?: string, letter?: string) =>
  (hex ? String.fromCodePoint(parseInt(hex, 16)) : letter ?? ''));

/** Writes selectors and trees for a page, with one name for one mark. */
export function forPage() {
  const names = new Map<string, string>();
  const nameFor = (mark: string) => {
    if (!names.has(mark)) names.set(mark, `data-mark-${names.size}`);
    return names.get(mark)!;
  };
  return {
    selector(selector: Selector): OnPage {
      const { part, selector: element, weight } = aim(selector.clone() as Selector);
      element.walk(node => {
        const isFree = node.type === 'attribute' || node.type === 'id' || (isPseudo(node) && !/^:(is|where|not|has)$/.test(nameOf(node)));
        if (isFree) node.replaceWith(parser.attribute({ attribute: nameFor(markOf(node)), value: undefined, raws: {} }));
      });
      return { part, selector: String(element), weight };
    },
    tree([root]: El[]): Placed {
      const place = ({ tag, marks, children }: El): Placed => ({
        tag: tag || 'i',
        classes: [...marks].filter(mark => mark.startsWith('.')).map(mark => unescaped(mark.slice(1))),
        attributes: [...marks].filter(mark => !mark.startsWith('.')).map(nameFor),
        children: children.map(place),
      });
      return place(root);
    },
  };
}

const shown = (el: El) => `${el.tag || 'any element'}${[...el.marks].join('')}`;

export type Comparison = { matched: number; difference?: string };

/** Tries both lists on trees made from the first one, up to the first element they treat differently. */
export function compare(before: Selector[], after: Selector[], { weights = true } = {}): Comparison {
  const [readBefore, readAfter] = [before, after].map(reading)
    .map(read => (weights ? read : (el: El) => read(el).replace(/ \([\d,]+\)/g, '')));
  let matched = 0;
  for (const tree of treesFor(before, dice())) {
    for (const el of tree) {
      const [was, is] = [readBefore(el), readAfter(el)];
      if (was) matched++;
      if (was !== is) {
        const around = ancestorsOf(el).map(shown).reverse().join(' > ');
        return { matched, difference: `${shown(el)}${around && ` in ${around}`}: ${was || 'no match'}, now ${is || 'no match'}` };
      }
    }
  }
  return { matched };
}

const PARSED = new Map<string, Selector[]>();
const parsed = (list: string): Selector[] => PARSED.get(list) ?? PARSED.set(list, parseList(list)).get(list)!;

const KNOWN_TO_ALL = /^:(is|where|not|has)$/;
const statesIn = (lists: string[]) => new Set(lists.join().match(/(?<![\\:]):[a-z-]+/g)?.filter(name => !KNOWN_TO_ALL.test(name)));

type Styled = { prop: string; lists: string[] };

/** The selector lists behind each declaration, by its text and place. A build merges and splits rules, but not these. */
export function styledBy(css: string): Map<string, Styled> {
  const styled = new Map<string, Styled>();
  postcss.parse(css).walkDecls(({ prop, value, important, parent }) => {
    if (parent?.type !== 'rule') return;
    const places: string[] = [];
    for (let around = parent.parent; around && around.type !== 'root'; around = around.parent as typeof around) {
      places.unshift('name' in around ? `@${around.name} ${around.params}` : (around as Rule).selector);
    }
    if (places.some(place => /^@\S*keyframes /.test(place))) return;
    const declaration = [...places, `${prop}: ${value}${important ? ' !important' : ''}`].join(' ');
    if (!styled.has(declaration)) styled.set(declaration, { prop, lists: [] });
    styled.get(declaration)!.lists.push((parent as Rule).selector);
  });
  return styled;
}

/** What the first sheet styles in a browser that does not know one of its pseudo-classes, and the second does not. */
export function lostInOlderBrowsers(before: string, after: string): string[] {
  const now = styledBy(after);
  const changes = new Map<string, { was: string[]; is: string[]; props: Set<string> }>();
  for (const [declaration, { prop, lists }] of styledBy(before)) {
    const later = now.get(declaration)?.lists ?? [];
    const was = lists.filter(list => !later.includes(list));
    const is = later.filter(list => !lists.includes(list));
    if (!was.length) continue;
    const key = JSON.stringify([was, is]);
    if (!changes.has(key)) changes.set(key, { was, is, props: new Set() });
    changes.get(key)!.props.add(prop);
  }
  const lost: string[] = [];
  for (const { was, is, props } of changes.values()) {
    for (const unknown of statesIn(was)) {
      const read = (list: string) => (list.includes(unknown) ? readWithout(unknown, parsed(list)) : parsed(list));
      const left = is.map(read);
      // a list that is read at all lacks only the alternatives that name the pseudo-class
      if (is.length && left.every(list => list.length)) continue;
      const { difference } = compare(was.flatMap(read), left.flat(), { weights: false });
      if (difference) lost.push(`without ${unknown}, ${[...props].join(' and ')} on ${difference}`);
    }
  }
  return lost;
}
