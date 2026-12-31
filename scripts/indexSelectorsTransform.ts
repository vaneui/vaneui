/** No `import.meta`, `node:` import or top-level work here, so that Jest can import it. */

import postcss, { type Rule } from "postcss";
import parser, { type Node, type Pseudo, type Selector } from "postcss-selector-parser";

type Weight = [ids: number, classes: number, types: number];

const parseList = (list: string): Selector[] => parser().astSync(list, { lossless: false }).nodes;
const selectorOf = (nodes: Node[]): Selector => parser.selector({ value: "", nodes: nodes.map((node) => node.clone()) as Selector["nodes"] });
const listOfOne = (name: ":is" | ":where", selector: Selector): Pseudo => parser.pseudo({ value: name, nodes: [selectorOf(selector.nodes)] });

const isPseudo = (node: Node): node is Pseudo => node.type === "pseudo";
const nameOf = (node: Node): string => (isPseudo(node) ? node.value.toLowerCase() : "");
const isList = (node: Node): node is Pseudo => /^:(is|where)$/.test(nameOf(node));
const isCombinator = (node: Node): boolean => node.type === "combinator";
const isAnyType = (node: Node): boolean => node.type === "universal" && String(node) === "*";
const isType = (node: Node): boolean => node.type === "tag" || (node.type === "universal" && !isAnyType(node));

/** Where the last compound starts, the one the styled element has to fit. */
const subjectStart = (selector: Selector): number => selector.nodes.map(isCombinator).lastIndexOf(true) + 1;
const subjectOf = (selector: Selector): Node[] => selector.nodes.slice(subjectStart(selector));

const add = (a: Weight, b: Weight): Weight => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const compare = (a: Weight, b: Weight): number => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const weightOf = (selector: Selector): Weight => selector.nodes.map(weightOfPart).reduce(add, [0, 0, 0]);
const heaviest = (selectors: Selector[]): Weight => selectors.map(weightOf).sort(compare).pop() ?? [0, 0, 0];

function weightOfPart(node: Node): Weight {
  const name = nameOf(node);
  if (["combinator", "universal", "comment"].includes(node.type) || name === ":where") return [0, 0, 0];
  if (isPseudo(node) && /^:(is|not|has)$/.test(name)) return heaviest(node.nodes);
  if (node.type === "id") return [1, 0, 0];
  if (node.type === "tag" || /^(::.*|:(before|after|first-line|first-letter))$/.test(name)) return [0, 0, 1];
  return [0, 1, 0];
}

/** Those with parentheses that `weightOfPart` can read. `:host(.a)`, `:nth-child(2 of .a)` and others add their own. */
const READABLE = /^:(is|where|not|has|lang|dir|nth-(last-)?(child|of-type))$/;

/** Without `&` and `:scope`, which change what a whole selector is relative to, and with a weight that can be read. */
function canLeaveList(selector: Selector): boolean {
  let canLeave = true;
  selector.walk((node) => {
    const isReadable = !isPseudo(node) || node.nodes.length === 0 || (READABLE.test(nameOf(node)) && !/^:nth-.* of\b/i.test(String(node)));
    if (!isReadable || node.type === "nesting" || nameOf(node) === ":scope") canLeave = false;
  });
  return canLeave;
}

/** The browser looks a rule up by a class or an id of the subject, also by one in a list of one. */
const isFiledByClass = (selector: Selector): boolean =>
  subjectOf(selector).some((node) =>
    node.type === "class" || node.type === "id" || (isList(node) && node.nodes.length === 1 && isFiledByClass(node.nodes[0])));

const offersClass = (node: Node): boolean => isList(node) && node.nodes.every(canLeaveList) && node.nodes.some(canBeFiledByClass);
const canBeFiledByClass = (selector: Selector): boolean => isFiledByClass(selector) || subjectOf(selector).some(offersClass);

/** Known to every browser that knows the list. Outside it, a part that a browser does not know drops the whole rule. */
const isPlain = (selector: Selector): boolean =>
  selector.nodes.every((node) =>
    ["class", "id", "attribute", "tag", "universal", "combinator"].includes(node.type) || (isList(node) && node.nodes.every(isPlain)));

/** A compound names one type at most. */
const canMerge = (selector: Selector, parts: Node[]): boolean => [...subjectOf(selector), ...parts].filter(isType).length < 2;

/** The selector with other parts in place of one part of its subject, the type of the element first. */
function withParts(selector: Selector, at: number, parts: Node[]): Selector {
  const start = subjectStart(selector);
  const subject = [...selector.nodes.slice(start, at), ...parts, ...selector.nodes.slice(at + 1)].filter((node) => !isAnyType(node));
  const inOrder = [...subject.filter(isType), ...subject.filter((node) => !isType(node))];
  return selectorOf([...selector.nodes.slice(0, start), ...(inOrder.length > 0 ? inOrder : [parser.universal()])]);
}

/** Weighs what it is given and leaves no element out, since nothing is `:not(*)`. */
const padding = ([ids, classes, types]: Weight): Node[] =>
  parseList(`:not(${Array(types).fill("_").join(" ")}${"#_".repeat(ids)}${"._".repeat(classes)}:not(*))`)[0].nodes;

/** The selector with one alternative in place of a list, as heavy as with the list. */
function withAlternative(selector: Selector, at: number, alternative: Selector, weight: Weight): Selector {
  if (nameOf(selector.nodes[at]) === ":where") return withParts(selector, at, [listOfOne(":where", alternative)]);
  // the build of an app writes an `:is()` of one without the `:is()`, but keeps a `:where()`
  const needsWhere = !isPlain(alternative) || compare(weightOf(alternative), weight) < 0;
  if (needsWhere) return withParts(selector, at, [listOfOne(":where", alternative), ...padding(weight)]);
  const needsList = alternative.nodes.some(isCombinator) || !canMerge(selector, alternative.nodes);
  return withParts(selector, at, needsList ? [listOfOne(":is", alternative)] : alternative.nodes);
}

/** The selector once per alternative of a list in its subject, where that files it by a class. */
function writeOut(selector: Selector): Selector[] {
  if (isFiledByClass(selector)) return [selector];
  const lists = subjectOf(selector).filter(offersClass) as Pseudo[];
  const list = lists.find(({ nodes }) => nodes.every(canBeFiledByClass)) ?? lists[0];
  if (!list) return [selector];
  const at = selector.nodes.indexOf(list);
  const weight = heaviest(list.nodes);
  return list.nodes.flatMap(writeOut).flatMap((alternative) => writeOut(withAlternative(selector, at, alternative, weight)));
}

const isAncestorList = (node: Node): node is Pseudo =>
  isPseudo(node) && nameOf(node) === ":is" && node.nodes.length === 1 && isPlain(node.nodes[0]) && node.nodes[0].nodes.some(isCombinator);

/** `S:is(A B)` as `A` and then `S` and `B` in one, so that the browser drops the rule at once where there is no `A`. */
function withAncestorFirst(selector: Selector): Selector {
  const list = selector.nodes.find(isAncestorList);
  if (!list || selector.nodes.some(isCombinator)) return selector;
  const [inner] = list.nodes;
  if (!canMerge(selector, subjectOf(inner))) return selector;
  const compound = withParts(selector, selector.nodes.indexOf(list), subjectOf(inner));
  return selectorOf([...inner.nodes.slice(0, subjectStart(inner)), ...compound.nodes]);
}

/** What stands around a rule: `rule`, or the name of an at-rule. */
function placesOf(rule: Rule): string[] {
  const places: string[] = [];
  for (let around: postcss.Node | undefined = rule.parent; around; around = around.parent) {
    places.push(around.type === "atrule" ? (around as postcss.AtRule).name.toLowerCase() : around.type);
  }
  return places;
}

/** Writes the alternatives of each selector out, so that the browser files the rule under the classes it is for. */
export function indexSelectors(css: string): string {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    const places = placesOf(rule);
    if (places.some((place) => place.endsWith("keyframes"))) return;
    // there, an ancestor written first has to stand inside the parent or the scope
    const isRelative = places.includes("rule") || places.includes("scope");
    const selectors = parseList(rule.selector);
    const written = selectors.flatMap(writeOut).map((selector) => (isRelative ? selector : withAncestorFirst(selector)));
    if (written.join() !== selectors.join()) rule.selector = written.join();
  });
  return root.toString();
}
