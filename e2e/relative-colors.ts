/** A browser may read a relative color from a plain origin and not from a light-dark() pair. */

const COLOR_FUNCTIONS = 'rgba?|hsla?|hwb|lab|lch|oklab|oklch|color';
const RELATIVE = new RegExp(`\\b(${COLOR_FUNCTIONS})\\(\\s*from\\s+`, 'gi');

/** Whether the text holds a relative color. */
export const hasRelativeColor = (text: string) => new RegExp(RELATIVE.source, 'i').test(text);

/** The text from `start` to its matching close paren (`start` points at an open paren). */
function balanced(text: string, start: number): string {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

/** `nested`: another relative color; `vars`: what a var() origin reads; `pair`: light-dark(); `literal`: the rest. */
export type Origin =
  | { fn: string; kind: 'var'; vars: string[]; text: string }
  | { fn: string; kind: 'pair' | 'nested' | 'literal'; text: string };

/** Every relative color in a value, with the function and its origin. */
export function relativeColorOrigins(value: string): Origin[] {
  const out: Origin[] = [];
  for (const match of value.matchAll(RELATIVE)) {
    const fn = match[1].toLowerCase();
    const at = match.index! + match[0].length;
    const rest = value.slice(at);
    if (/^var\(/i.test(rest)) {
      const text = balanced(value, at + 3);
      out.push({ fn, kind: 'var', vars: [...text.matchAll(/--[\w-]+/g)].map(m => m[0]), text: `var${text}` });
    } else if (/^light-dark\(/i.test(rest)) {
      out.push({ fn, kind: 'pair', text: `light-dark${balanced(value, at + 10)}` });
    } else if (new RegExp(`^(${COLOR_FUNCTIONS})\\(\\s*from\\s`, 'i').test(rest)) {
      out.push({ fn, kind: 'nested', text: rest.slice(0, rest.indexOf('(')) });
    } else {
      out.push({ fn, kind: 'literal', text: rest.split(/[\s)]/)[0] });
    }
  }
  return out;
}

/** The index of the paren that closes the one at `open`. */
function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return -1;
}

/** Splits a condition at its top-level `and` / `or` (CSS does not mix the two without parens). */
function splitTop(condition: string): { parts: string[]; op: 'and' | 'or' | undefined } {
  const parts: string[] = [];
  let op: 'and' | 'or' | undefined;
  let depth = 0, start = 0;
  for (let i = 0; i < condition.length; i++) {
    const c = condition[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && /\s/.test(c)) {
      const keyword = /^\s+(and|or)(?=\s|\()/i.exec(condition.slice(i));
      if (keyword) {
        const found = keyword[1].toLowerCase() as 'and' | 'or';
        if (op && op !== found) throw new Error(`@supports mixes and/or without parens: ${condition}`);
        op = found;
        parts.push(condition.slice(start, i).trim());
        i += keyword[0].length - 1;
        start = i + 1;
      }
    }
  }
  parts.push(condition.slice(start).trim());
  return { parts, op };
}

/** `feature` answers each test: a declaration without its parens, or a call such as `selector(:has(a))`. */
export function evaluateSupports(condition: string, feature: (test: string) => boolean): boolean {
  const text = condition.trim();
  const not = /^not(?=\s|\()\s*/i.exec(text);
  if (not) return !inParens(text.slice(not[0].length), feature);
  const { parts, op } = splitTop(text);
  if (parts.length === 1) return inParens(parts[0], feature);
  const values = parts.map(part => inParens(part, feature));
  return op === 'and' ? values.every(Boolean) : values.some(Boolean);
}

function inParens(text: string, feature: (test: string) => boolean): boolean {
  const part = text.trim();
  if (part.startsWith('(') && closeOf(part, 0) === part.length - 1) {
    const inner = part.slice(1, -1).trim();
    // a declaration (`color: ...`) is one test; anything else in parens is a condition
    return /^-*[a-z][\w-]*\s*:/i.test(inner) ? feature(inner) : evaluateSupports(inner, feature);
  }
  return feature(part);
}

/** Whether a test in a condition reads a relative color from a light-dark() origin. */
const testsLightDarkOrigin = (test: string) => relativeColorOrigins(test).some(origin => origin.kind === 'pair');

/** The tests in the conditions, each once. */
function testsIn(conditions: readonly string[]): string[] {
  const tests = new Set<string>();
  // evaluateSupports answers every test of a condition (no short cut), so this sees them all
  for (const condition of conditions) evaluateSupports(condition, test => { tests.add(test.trim()); return true; });
  return [...tests];
}

/** Tries every combination of answers to the other tests, so a `not` or an `or` is read as a browser may. */
function needs(conditions: readonly string[], target: (test: string) => boolean): boolean {
  const others = testsIn(conditions).filter(test => !target(test));
  if (others.length > 16) throw new Error(`too many tests to try every answer: ${conditions.join(' and ')}`);
  const passes = (targets: boolean, answers: number) => conditions.every(condition => evaluateSupports(condition, test =>
    target(test) ? targets : ((answers >> others.indexOf(test.trim())) & 1) === 1));
  let passesWithThem = false;
  for (let answers = 0; answers < 1 << others.length; answers++) {
    if (passes(false, answers)) return false;
    if (passes(true, answers)) passesWithThem = true;
  }
  return passesWithThem;
}

/** Whether a browser without relative colors fails the conditions, whatever else it supports. */
export const requiresRelativeColor = (conditions: readonly string[]) => needs(conditions, hasRelativeColor);

/** Whether a browser that reads a plain origin but no light-dark() pair fails the conditions. */
export const requiresLightDarkOrigin = (conditions: readonly string[]) => needs(conditions, testsLightDarkOrigin);
