import postcss, { type Rule } from 'postcss';
import { indexSelectors } from '../../../scripts/indexSelectorsTransform';
import { APP_BUILDS } from './utils/appBuild';
import {
  compare, couldBeFiledByClass, filedUnder, lostInOlderBrowsers, matches, namesAnAncestor, parseList, reading, readWithout, treesFor, dice,
  selectorsIn, styledBy, weightOf, type El,
} from './utils/selectorMeaning';

/** The step that writes the alternatives of a selector out, so that the browser files each under its own class. */

const BODY = ' { color: red }';

/** The selectors of the one rule in a stylesheet after the step, without spaces that say nothing. */
const stepped = (selector: string): string[] => {
  const rule = postcss.parse(indexSelectors(selector + BODY)).first as Rule;
  return parseList(rule.selector).map(String);
};

/** The rule of a selector before and after the step, on trees made for it. */
const change = (selector: string) => compare(parseList(selector), stepped(selector).flatMap(parseList));

const el = (tag: string, marks = '', children: El[] = []): El => {
  const made: El = { tag, marks: new Set(marks.split(' ').filter(Boolean)), children };
  for (const child of children) child.parent = made;
  return made;
};

describe('the reader of these tests', () => {
  const PLAIN = [
    '.a', 'p.a > .b', '.a .b', '.a ~ .b', '.a + p', ':is(.a, .b)', '.a:not(.b)', '.a:not(.b, .a *)', ':is(.a .b, .c) p', '[data-a] p',
    ':where(.a, .b) > i', '.a:is([data-a] *)', '.b:has(> .a)', '.b:has(.a)', '#x .a', ':is(p, .a) ~ *', '*',
  ];

  /** The tree as markup, each element with its place in the tree. A `p` would close another, so it is an `u`. */
  function pageOf(tree: El[]): HTMLElement {
    const page = document.createElement('div');
    const add = (node: El, parent: HTMLElement) => {
      const made = parent.appendChild(document.createElement(node.tag.replace(/^p$/, 'u') || 'i'));
      made.dataset.place = String(tree.indexOf(node));
      for (const mark of node.marks) {
        if (mark.startsWith('.')) made.classList.add(mark.slice(1));
        else if (mark.startsWith('#')) made.id = mark.slice(1);
        else made.setAttribute(mark.slice(1, -1), '');
      }
      node.children.forEach(child => add(child, made));
    };
    add(tree[0], page);
    return page;
  }

  it.each(PLAIN)('finds with %s what the browser finds', selector => {
    const [parsed] = parseList(selector);
    let found = 0;
    for (const tree of treesFor(PLAIN.flatMap(parseList), dice())) {
      tree.forEach(node => { node.tag ||= 'i'; });
      const inBrowser = [...pageOf(tree).querySelectorAll<HTMLElement>(selector.replace(/\bp\b/g, 'u'))].map(node => Number(node.dataset.place));
      const here = tree.flatMap((node, place) => (matches(node, parsed) ? [place] : []));
      expect(here).toEqual(inBrowser);
      found += here.length;
    }
    expect(found).toBeGreaterThan(0);
  });

  it.each<[string, number[]]>([
    ['.a', [0, 1, 0]], ['#a .b p', [1, 1, 1]], [':where(#a, .b)', [0, 0, 0]], [':is(#a, .b) p', [1, 0, 1]], [':not(.a, p.b.c)', [0, 2, 1]],
    ['.a:has(> #b)', [1, 1, 0]], ['.a:hover::before', [0, 2, 1]], ['.a:before', [0, 1, 1]], ['*', [0, 0, 0]], ['[data-a]:is(:where(.b), p)', [0, 1, 1]],
  ])('weighs %s as %j', (selector, weight) => {
    expect(weightOf(parseList(selector)[0])).toEqual(weight);
  });

  it('tells a lost alternative, a lost weight and a wider match apart from the same rule', () => {
    const difference = (before: string, after: string) => compare(parseList(before), parseList(after)).difference;
    expect(difference(':is(.a, .b)', '.b, .a')).toBeUndefined();
    expect(difference(':is(.a, .b)', '.a')).toMatch(/^any element\.b.*: element \(0,1,0\), now no match$/);
    expect(difference(':is(.a, #b)', '.a, #b')).toMatch(/element \(1,0,0\), now element \(0,1,0\)$/);
    expect(difference('.p > :is(.q .a, .b)', '.p > .q .a, .p > .b')).toBeDefined();
    expect(difference('.a:not(.b, .c)', '.a:not(.b)')).toBeDefined();
    expect(difference(':is(.a, .b)::before', '.a, .b::before')).toBeDefined();
  });
});

const WRITTEN_OUT: [selector: string, count: number][] = [
  [':is(.vane-button, .vane-icon-button)[data-loading="true"]', 2],
  [':is(.vane-nav-link, .vane-menu-item, .vane-menu-label)[data-size="xs"]', 3],
  [':is(.vane-input, .vane-select, .vane-textarea):is([data-status="error"], :user-invalid):not(:focus-visible)', 3],
  [':where(.flex-row, .flex-row-reverse) > :is(.vane-text, .vane-title, .vane-link):not(.truncate, .text-nowrap)', 3],
  [':where(:is(.vane-button, .vane-input, a.vane-card[href]):not(:disabled, :is(.vane-input):is([data-readonly="true"]))):hover', 3],
  [':is(a.vane-card, a.vane-chip, a.vane-badge)[href]:hover', 3],
  [':is(.vane-nav-link[data-active], .vane-menu-item[aria-current]:not([aria-current="false"]))[data-variant="outline"]', 2],
  [':is(.vane-list:not(:where(.bg-\\(--bg-color\\))), .vane-menu-label)[data-variant="filled"]', 2],
  [':is(.vane-input, .vane-textarea)::placeholder', 2],
  [':is(.vane-checkbox, .vane-radio):before', 2],
  [':is(:where(.a, .b), .c)', 3],
  [':is(.a, :is(.b, :where(.c, .d)))', 4],
  [':where(:is(.a, .b):is(:hover, :focus))', 2],
  ['a:is(.a, .b)', 2],
  ['*:is(.a, .b)', 2],
  ['.p > :is(.q .a, .b)', 2],
  ['.p :is(.q > .a, .r ~ .b, .c)', 3],
  [':is(.p > .a, .b ~ .c):hover', 2],
  [':is(.a, .b):is(.c, .d)', 2],
  ['.other, :is(.a, .b), .last', 4],
];

describe('an alternative of the subject becomes a selector of its own', () => {
  it.each(WRITTEN_OUT)('%s', (selector, count) => {
    const selectors = stepped(selector);
    expect(change(selector)).toEqual({ matched: expect.any(Number) });
    expect(selectors.flatMap(parseList).map(filedUnder).filter(file => file !== 'class')).toEqual([]);
    expect(selectors).toHaveLength(count);
  });

  it('and one that names no class stays behind on its own', () => {
    const boxes = ':is(.vane-button, .vane-avatar, svg):is([data-skeleton], [data-skeleton] *)';
    const marks = ':is([data-status="error"], :user-invalid, .vane-input-error-icon, .vane-select-chevron)';
    for (const selector of [boxes, marks]) {
      expect(change(selector)).toEqual({ matched: expect.any(Number) });
      const files = stepped(selector).flatMap(parseList).map(filedUnder);
      expect(files.filter(file => file === 'class')).toHaveLength(2);
      expect(stepped(selector).filter(text => parseList(text).some(couldBeFiledByClass))).toEqual([]);
    }
  });
});

describe('each keeps the weight the list gives it', () => {
  const weightsOf = (selector: string, tree: El) => reading(stepped(selector).flatMap(parseList))(tree);

  it.each<[string, El, string]>([
    [':is(.a, #b)', el('i', '.a'), 'element (1,0,0)'],
    [':is(.a, #b)', el('i', '#b'), 'element (1,0,0)'],
    [':is(.a, #b)[data-c]:hover', el('i', '.a [data-c] :hover'), 'element (1,2,0)'],
    [':is(.a, .b.c)', el('i', '.a'), 'element (0,2,0)'],
    [':is(.a, svg)', el('svg'), 'element (0,1,0)'],
    [':is(p.a, .b.c.d)', el('p', '.a'), 'element (0,3,0)'],
    [':is(.a, .b)::before', el('i', '.a'), '::before (0,1,1)'],
    [':is(.a, #b)::before', el('i', '.a'), '::before (1,0,1)'],
    [':where(.a, #b)', el('i', '.a'), 'element (0,0,0)'],
    [':where(.a, .b):hover', el('i', '.b :hover'), 'element (0,1,0)'],
    [':is(:where(.a, #x), .b)', el('i', '.a'), 'element (0,1,0)'],
    [':where(:is(.a, #b), .c)', el('i', '.a'), 'element (0,0,0)'],
  ])('%s', (selector, element, expected) => {
    expect(weightsOf(selector, element)).toBe(expected);
    expect(reading(parseList(selector))(element)).toBe(expected);
    expect(change(selector).difference).toBeUndefined();
  });

  it('an alternative with an ancestor of its own weighs as much as the heaviest', () => {
    const child = el('i', '.a');
    el('p', '#q', [child]);
    expect(weightsOf(':is(#q > .a, .b)', child)).toBe('element (1,1,0)');
    expect(weightsOf(':is(#q > .c, .a)', child)).toBe('element (1,1,0)');
  });
});

const ONE_NOT_KNOWN = [
  ':is(.a, .b:not-known-yet)',
  ':is(.a, .b, :not-known-yet)',
  ':is(:not-known-yet .a, .b)',
  ':is(.a:not(:not-known-yet), .b)',
  ':is(.a:is(:hover, :not-known-yet), .b)',
  ':where(.a, .b:has(:not-known-yet))::before',
  '.other, .a:is(:not-known-yet *)',
  '.other, .a:is(.b:not-known-yet > *)',
  ':is([data-status="error"], :not-known-yet, .vane-input-error-icon, .vane-select-chevron)',
  ':is(.vane-checkbox:is(:checked, :not-known-yet), .vane-radio:checked)[data-variant="filled"]',
  ':is(.a, .b:where(:not-known-yet))',
  ':is(.a, p.b:not-known-yet)',
  ':is(.a:not-known-yet, #b)',
  ':is(.a, .b:not-known-yet)::before',
  '.p > :is(.a, .q > .b:not-known-yet)',
  ':is(.a, .b:not-known-yet) > :is(.c, .d)',
  // a list of one, which a build may write without the list
  ':is(.a:is(:not-known-yet), .b)',
  ':is(:is(.a:not-known-yet), .b)',
  ':is(.p:is(:not-known-yet) > .a, .b)',
  ':is(.a:not(.c):is(:not-known-yet), .b)',
  // and all of them, so that only the rest of the selector list or a rule merged with it is left
  '.other, :is(.a:not-known-yet, .b:not-known-yet)',
  ':where(.a:not-known-yet, .b:not-known-yet)::before, .other',
];

describe('a browser that does not know one alternative still applies the rule to the others', () => {
  it.each(ONE_NOT_KNOWN)('%s', selector => {
    const [before, after] = [parseList(selector), stepped(selector).flatMap(parseList)];
    expect(change(selector).difference).toBeUndefined();
    const [then, now] = [before, after].map(list => readWithout(':not-known-yet', list));
    expect(then.length).toBeGreaterThan(0);
    expect(compare(then, now, { weights: false })).toEqual({ matched: expect.any(Number) });
  });

  /** Each rule with a declaration of its own, after a rule with the same one, which a build merges it with. */
  const sheet = ONE_NOT_KNOWN.map((selector, i) => `.next { --case-${i}: 1 }\n${selector} { --case-${i}: 1 }`).join('\n');
  const named = (text: string) => text.replace(/--case-(\d+)/g, (_, i) => ONE_NOT_KNOWN[Number(i)]);

  it.each(Object.keys(APP_BUILDS))('also after the build of an app with %s', name => {
    const [then, now] = [sheet, indexSelectors(sheet)].map(APP_BUILDS[name]);
    expect(styledBy(then).size).toBe(ONE_NOT_KNOWN.length);
    expect(lostInOlderBrowsers(then, now).map(named)).toEqual([]);
  });

  it('the reader finds what a build takes from such a browser, in a rule it merged or split too', () => {
    const lost = (before: string, after: string) => lostInOlderBrowsers(before + BODY, after + BODY);
    expect(lost(':is(.a, .b:not-known-yet)', '.a, .b:not-known-yet')).toEqual(['without :not-known-yet, color on any element.a: element, now no match']);
    expect(lost(`.a${BODY} :is(.b:not-known-yet)`, '.a, .b:not-known-yet')).toHaveLength(1);
    expect(lost(':is(.a, .b:not-known-yet)', `.a${BODY} .b:not-known-yet`)).toEqual([]);
    expect(lost(':is(.a, .b:not-known-yet)', '.a, :is(.b:not-known-yet)')).toEqual([]);
  });

  it('the reader drops the whole rule for one it does not know outside :is() and :where()', () => {
    expect(readWithout(':not-known-yet', parseList('.a, .b:not-known-yet'))).toEqual([]);
    expect(readWithout(':not-known-yet', parseList(':is(.a, .b:not-known-yet)')).map(String)).toEqual([':is(.a)']);
  });
});

describe('what the step wrote keeps its meaning in the build of an app', () => {
  const SELECTORS = [
    ...WRITTEN_OUT.map(([selector]) => selector), ...ONE_NOT_KNOWN,
    ':is(.a, #b)', ':is(.a, .b.c)', ':is(.a, #b)[data-c]:hover', ':is(p.a, .b.c.d)::before', ':is(.a, svg, #q > .c)', ':where(.a, #b):focus',
    ':is(:where(.a, #x), .b)', '.a:is(.p > .q *)::before', ':is(.a, .b):is([data-skeleton] *)', '.last:is(.peer ~ *)', '.a:is(.p .b)',
  ];
  const sheet = SELECTORS.map((selector, i) => `${selector} { --case-${i}: 1 }`).join('\n');

  it.each(Object.keys(APP_BUILDS))('%s', name => {
    const built = styledBy(APP_BUILDS[name](indexSelectors(sheet)));
    const differences = SELECTORS.flatMap((selector, i) => {
      const { difference } = compare(parseList(selector), built.get(`--case-${i}: 1`)?.lists.flatMap(parseList) ?? []);
      return difference ? [`${selector}\n  ${difference}`] : [];
    });
    expect(differences).toEqual([]);
  });
});

describe('an ancestor inside :is() on the first compound moves in front of the element', () => {
  it.each<[string, string[]]>([
    ['.vane-button:is([data-skeleton] *)', ['[data-skeleton] .vane-button']],
    ['svg:is([data-skeleton] *)', ['[data-skeleton] svg']],
    [':is(.\\*\\:outline > *)', ['.\\*\\:outline>*']],
    [':is(.divided > *):not(:first-child)', ['.divided>:not(:first-child)']],
    ['.a:is(.p > .q *)::before', ['.p>.q .a::before']],
    ['.a:is(.p .b)', ['.p .a.b']],
    [':is(.a, .b):is([data-skeleton] *)', ['[data-skeleton] .a', '[data-skeleton] .b']],
    ['.last:is(.peer ~ *)', ['.peer~.last']],
  ])('%s', (selector, expected) => {
    const universal = (text: string) => text.replace(/([ >~+])\*(?=:)/g, '$1');
    expect(stepped(selector).map(universal)).toEqual(expected);
    expect(change(selector)).toEqual({ matched: expect.any(Number) });
  });

  it.each([
    // the parent and the ancestor are not one chain of elements
    '.p > .a:is([data-skeleton] *)',
    '.p .a:is(.q > *)',
    '.a:is(.p *):is(.q *)',
    '.a:is(.p *) > .b',
    '.a:is(.p *):is(.q > *):not(.b *)',
    // an :is() that weighs nothing, and lists whose alternatives weigh apart
    '.a:where(.p *)',
    '.a:is(.p *, #b)',
    '.a:not(.p *)',
    'a:is(.p b)',
    'a:is(.p a)',
    '.a:is(:where(.peer):checked ~ *)',
  ])('and the meaning of %s stays', selector => {
    expect(change(selector).difference).toBeUndefined();
  });

  it('but not in a nested rule, where what stands in front sits inside the parent', () => {
    const css = '.p { svg:is([data-skeleton] *) { color: red } &:is([data-skeleton] *) { color: blue } }';
    const [before, after] = [css, indexSelectors(css)].map(selectorsIn);
    expect(after).toHaveLength(before.length);
    before.forEach((selector, i) => expect(compare(parseList(selector), parseList(after[i])).difference).toBeUndefined());
  });

  // the reader does not see the scope, so e2e/index-selectors.spec.ts shows the elements this keeps
  it.each(['@scope (.s) { RULE }', '@scope (.s) to (.t) { @media print { RULE } }'])('nor in %s, where it would sit inside the scope', place => {
    const selector = ':is(.a, .b):is(.p *)';
    const after = selectorsIn(indexSelectors(place.replace('RULE', selector + BODY))).flatMap(parseList);
    expect(after.map(filedUnder)).toEqual(['class', 'class']);
    expect(after.filter(namesAnAncestor).map(String)).toEqual([]);
    expect(compare(parseList(selector), after).difference).toBeUndefined();
  });
});

describe('a list stays whole when what it holds means or weighs something else outside it', () => {
  it.each([
    // the list matches a `.b` outside the parent, and one that is the scope root; a `.b` of its own matches neither
    '.p { :is(&.a, .b) { color: red } }',
    '.p { :is(.a:not(&), .b) { color: red } }',
    '@scope (.s) { :is(:scope.a, .b) { color: red } }',
    '@scope (.s) { :is(.a:not(:scope), .b) { color: red } }',
    // what is in the parentheses adds to the weight that `.b` has to keep
    ':is(:host(.a), .b) { color: red }',
    ':is(.a:nth-child(2 of .c), .b) { color: red }',
  ])('%s', css => {
    expect(indexSelectors(css)).toBe(css);
  });
});

describe('what has nothing to gain stays byte for byte', () => {
  it.each([
    '.vane-button:is([data-disabled="true"], :disabled):not([aria-expanded="true"])',
    '.vane-card:is(.rounded-\\(--br\\), .rounded-\\(--br-squircle\\)) > .vane-img',
    '.vane-textarea:is([data-skeleton], [data-skeleton] *)',
    '#id:is(.a, .b)',
    ':is(.vane-nav-link, .vane-menu-item)[data-variant="filled"] .vane-progress',
    ':is(td, th) .vane-code',
    ':where(.a)',
    // filed by their type today: by the attribute, each would be tried on every component of the page
    'svg:where([data-vane-type], [data-vane-type] *)',
    'input:where([type="button"], [type="submit"])',
    '[hidden]:where(:not([hidden="until-found"]))',
    '.a:not(:is(.b, .c), .d)',
    '.a:has(> :is(.b, .c))',
    '.vane-field:has(:is(.vane-input, .vane-select):disabled) .vane-label',
    '.vane-field-focus:focus-visible',
    // look-alikes: a class and an attribute that hold the text of a list
    '.has-\\[\\:is\\(input\\,select\\)\\:disabled\\]\\:opacity-50:has(:is(input, select):disabled)',
    '[title=":is(.a, .b)"]',
    '[class~="border-[length:var(--bw)]"]:not(.a, .b)',
    '.a,\n  .b',
  ])('%s', selector => {
    const css = `${selector}${BODY}`;
    expect(indexSelectors(css)).toBe(css);
  });
});

describe('the rest of a stylesheet', () => {
  const SHEET = `@charset "utf-8";
@layer theme, base, components;
@import url("a.css") layer(base);
/* :is(.a, .b) { } */
@property --vane-a { syntax: "*"; inherits: false }
@font-face { font-family: ":is(.a, .b)"; src: url(a.woff2) }
@layer components {
  :is(.a, .b) { color: red; --list: ":is(.a, .b) {}"; background: url("a.svg#:is(.a,.b)") !important }
  @media (width >= 48rem) { :is(.a, .b):hover { color: blue } }
  @supports selector(:is(.a, .b)) and (not (color: rgb(from red r g b))) { :is(.a, .b)::before { content: "}" } }
  @container card (width > 20rem) { :is(.a, .b) > :is(.c, .d) { color: green } }
}
@scope (:is(.a, .b)) to (:is(.c, .d) > :not(:scope)) {
  :scope :is(.e, .f)[data-size="md"] { color: red }
  :is(.e, .f):is([data-skeleton] *) { color: blue }
}
@keyframes pulse { from, 50% { opacity: 1 } to { opacity: 0 } }
@-webkit-keyframes old { 0%, to { opacity: 1 } }
@page :first { margin: 1cm }
:is(.a, .b), .c { & > .d { color: red } &:is(.e, .f) { color: blue } :is(.g, .h) & { color: green } @media print { color: black } }
`;

  const withoutSelectors = (css: string) => {
    const root = postcss.parse(css);
    root.walkRules(rule => {
      if (!/keyframes$/.test('name' in rule.parent! ? String(rule.parent.name) : '')) rule.selector = 'rule';
    });
    return root.toString();
  };

  it('stays in its order: layers, conditions, scopes, keyframes, nested rules, strings and comments', () => {
    const after = indexSelectors(SHEET);
    expect(after).not.toBe(SHEET);
    expect(withoutSelectors(after)).toBe(withoutSelectors(SHEET));
  });

  it('means the same in every rule, nested ones too', () => {
    const [before, after] = [SHEET, indexSelectors(SHEET)].map(selectorsIn);
    before.forEach((selector, i) => {
      if (/^(from|to|0%)/.test(selector)) expect(after[i]).toBe(selector);
      else expect({ selector, ...compare(parseList(selector), parseList(after[i])) }).toEqual({ selector, matched: expect.any(Number) });
    });
  });

  it('changes nothing more when the step runs again', () => {
    const once = indexSelectors(SHEET);
    expect(indexSelectors(once)).toBe(once);
  });

  it('may be empty', () => {
    expect(indexSelectors('')).toBe('');
  });
});
