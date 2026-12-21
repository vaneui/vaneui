/**
 * Relative colors (`oklch(from <origin> ...)`) and the @supports conditions that guard them, read
 * the same way from the CSS sources (src/components/tests/relativeColorSupports.css.test.ts) and from
 * the built stylesheets in a browser (e2e/relative-color-supports.spec.ts).
 *
 * A browser that parses a relative color with a plain origin may still fail on an origin that holds
 * a light-dark() pair: caniuse lists relative colors as partial in Chrome 123 to 130, Firefox 128 to
 * 132 and Safari 17.5 to 17.6 (iOS 17.5 to 17.7), the versions that have light-dark(); its note is
 * about currentcolor and system colors, and a pair origin is not shown to work there. Such a browser
 * passes `@supports (color: oklch(from red l c h))`, and if it cannot read the pair, a rule in that
 * block whose origin is one is invalid at computed-value time: the property falls back to `unset`.
 * So a block whose rules can take a pair as an origin asks for a light-dark() origin too, rather
 * than assume it works.
 */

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

/** Where a relative color takes its color from. `nested` is another relative color, whose own
 *  origin is listed apart; `vars` the custom properties a var() origin reads, fallbacks included;
 *  `pair` a light-dark() written as the origin; `literal` anything else (`red`, `#fff`, `rgb(...)`). */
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

/**
 * Evaluates an @supports condition (the text after `@supports`) with `feature` answering each test
 * in it: a declaration such as `color: oklch(from red l c h)` (without its parens), or a function
 * test such as `selector(:has(a))`.
 */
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

/**
 * Whether the conditions need the tests `target` picks: under no answers to the other tests do they
 * pass while those tests fail, and under some answers they pass while those tests pass. Every
 * combination of answers to the other tests is tried, so a `not (...)` or an `or` among them is read
 * the way some browser reads it.
 */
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

/** Whether a browser without relative colors fails the conditions whatever it answers to their
 *  other tests, so it never applies what they guard. */
export const requiresRelativeColor = (conditions: readonly string[]) => needs(conditions, hasRelativeColor);

/** Whether a browser that reads a relative color from a plain origin but not from a light-dark()
 *  pair fails the conditions whatever it answers to their other tests (a plain origin among them),
 *  so it never applies what they guard. */
export const requiresLightDarkOrigin = (conditions: readonly string[]) => needs(conditions, testsLightDarkOrigin);
