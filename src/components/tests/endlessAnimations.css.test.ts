import * as fs from 'fs';
import * as path from 'path';
import postcss, { type AtRule, type Declaration, type Root } from 'postcss';

/** Opacity and transforms run off the main thread; anything else styles the page again on every frame, for ever. */
const COMPOSITED = ['opacity', 'transform', 'translate', 'rotate', 'scale'];

interface Endless { where: string; names: string[]; changes: string[] }

/** Every rule that runs an animation without end, with the keyframes it can name and the properties they change. */
function endlessAnimations(roots: { file: string; root: Root }[]): Endless[] {
  const keyframes = new Map<string, Set<string>>();
  const values = new Map<string, string[]>();
  for (const { root } of roots) {
    root.walkAtRules(/keyframes$/i, (rule: AtRule) => {
      const changes = keyframes.get(rule.params) ?? new Set<string>();
      rule.walkDecls((decl) => { if (decl.prop !== 'animation-timing-function') changes.add(decl.prop); });
      keyframes.set(rule.params, changes);
    });
    root.walkDecls(/^--/, (decl) => { values.set(decl.prop, [...(values.get(decl.prop) ?? []), decl.value]); });
  }

  /** The words of a value, with those of each custom property it reads. */
  const words = (value: string, read = new Set<string>()): string[] =>
    (value.match(/-{0,2}[a-z_][\w-]*/gi) ?? []).flatMap((word) => {
      if (!word.startsWith('--') || read.has(word)) return [word];
      read.add(word);
      return (values.get(word) ?? []).flatMap(inner => words(inner, read));
    });

  const out: Endless[] = [];
  for (const { file, root } of roots) {
    root.walkRules((rule) => {
      const own = rule.nodes.filter((node): node is Declaration => node.type === 'decl');
      const wordsOf = (...props: string[]) => own.filter(decl => props.includes(decl.prop)).flatMap(decl => words(decl.value));
      const shorthand = wordsOf('animation');
      const names = [...new Set([...shorthand, ...wordsOf('animation-name')])].filter(word => keyframes.has(word));
      // a name on its own can join a count that another rule sets; a scroll timeline ends with the scroll
      const nameAlone = names.length > 0 && !own.some(decl => /^animation(-iteration-count|-timeline)?$/.test(decl.prop));
      if (!nameAlone && ![...shorthand, ...wordsOf('animation-iteration-count')].includes('infinite')) return;
      const changes = names.length > 0 ? names.flatMap(name => [...keyframes.get(name)!]) : ['no keyframes named here'];
      out.push({ where: `${file}:${rule.source?.start?.line} ${rule.selector}`, names, changes: [...new Set(changes)] });
    });
  }
  return out;
}

/** What each endless animation changes that costs style work, by place. */
const costly = (found: Endless[]) => found
  .map(({ where, changes }) => ({ where, changes: changes.filter(property => !COMPOSITED.includes(property)) }))
  .filter(({ changes }) => changes.length > 0);

const CSS_DIR = path.resolve(__dirname, '../css');
const library = endlessAnimations(fs.readdirSync(CSS_DIR).filter(file => file.endsWith('.css')).sort()
  .map(file => ({ file, root: postcss.parse(fs.readFileSync(path.join(CSS_DIR, file), 'utf-8')) })));

describe('endless animations in the stylesheets', () => {
  it('change opacity or a transform and nothing else', () => {
    expect(costly(library)).toEqual([]);
  });

  it('include the Spinner and the indeterminate Progress in both directions', () => {
    const names = library.flatMap(found => found.names);
    expect(names).toEqual(expect.arrayContaining(['vane-spin', 'vane-progress-slide', 'vane-progress-slide-rtl']));
  });

  it.each([
    ['the shorthand', '.a { animation: glow 1s ease infinite; }'],
    ['the longhands', '.a { animation-name: glow; animation-iteration-count: infinite; }'],
    ['a name in a custom property', '[dir="rtl"] { --name: glow; } .a { animation: fade 1s infinite; animation-name: var(--name, fade); }'],
    ['a count in a custom property', ':root { --pulse: glow 1s var(--count); --count: infinite; } .a { animation: var(--pulse); }'],
    ['a name in a rule of its own', '.a { animation: fade 1s infinite; } .a:hover { animation-name: glow; }'],
  ])('are found through %s', (_, css) => {
    const root = postcss.parse(`@keyframes glow { 50% { color: red; opacity: 0; } } @keyframes fade { 50% { opacity: 0; } } ${css}`);
    expect(costly(endlessAnimations([{ file: 'sample.css', root }])).flatMap(({ changes }) => changes)).toEqual(['color']);
  });
});
