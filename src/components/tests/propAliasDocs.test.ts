import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { NO_EFFECT_ON_FIELD, NO_EFFECT_ON_SCRIM, NO_EFFECT_ON_TEXT_CONTROL } from './utils/noEffectProps';

// An editor reads the new name from the `@deprecated` tag, so this reads the types the way an editor does.

const NEW_NAME: Record<string, string> = {
  tag: 'as',
  startSection: 'prefix',
  endSection: 'suffix',
  popup: 'content',
  desktopHide: 'laptopHide',
  desktopShow: 'laptopShow',
  desktopStack: 'laptopStack',
  desktopWFull: 'laptopWFull',
  flexNoWrap: 'flexNowrap',
  radiogroup: 'radioGroup',
};

const root = path.resolve(__dirname, '../../..');

type Documented = { component: string; prop: string; text: string; deprecated: string | undefined };

/** The props with these names, or every prop the library declares itself (and React does not). `within` looks in a prop. */
function documentedProps(names?: readonly string[], within?: string): Documented[] {
  const config = ts.getParsedCommandLineOfConfigFile(path.join(root, 'tsconfig.json'), { noEmit: true }, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(String(d.messageText)); },
  })!;
  const entry = path.join(root, 'src/index.ts');
  const program = ts.createProgram([entry], config.options);
  const checker = program.getTypeChecker();
  const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)!)!);
  const text = (parts: ts.SymbolDisplayPart[] | undefined) => ts.displayPartsToString(parts);
  return exported.filter(symbol => /^[A-Z]/.test(symbol.name)).flatMap((symbol) => {
    const value = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    if (!(value.flags & ts.SymbolFlags.Value) || !value.valueDeclaration) return [];
    const props = checker.getTypeOfSymbolAtLocation(value, value.valueDeclaration).getCallSignatures()[0]?.parameters[0];
    if (!props) return [];
    const given = checker.getTypeOfSymbolAtLocation(props, value.valueDeclaration);
    const inner = within ? given.getProperty(within) : undefined;
    if (within && !inner) return [];
    const type = inner ? checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(inner, value.valueDeclaration)) : given;
    const own = (prop: ts.Symbol) => prop.declarations?.some(d => !d.getSourceFile().fileName.includes('/node_modules/')) ?? false;
    const all = names ? names.flatMap(name => type.getProperty(name) ?? []) : type.getProperties().filter(own);
    return all.map((found) => {
      const prop = found.name;
      const tag = found.getJsDocTags(checker).find(t => t.name === 'deprecated');
      return { component: symbol.name, prop, text: text(found.getDocumentationComment(checker)), deprecated: tag && text(tag.text) };
    });
  });
}

describe('what an editor says about a renamed prop', () => {
  let props: Documented[];
  beforeAll(() => { props = documentedProps([...Object.keys(NEW_NAME), ...Object.values(NEW_NAME)]); }, 60_000);

  const wrong = (list: Documented[], holds: (d: Documented) => boolean) => {
    const failing = [...new Set(list.filter(d => !holds(d)).map(d => d.component))];
    return failing.length > 8 ? [...failing.slice(0, 8), `and ${failing.length - 8} more`] : failing;
  };

  it.each(Object.entries(NEW_NAME))('%s is deprecated on every component that has it, and names %s', (old, now) => {
    const all = props.filter(d => d.prop === old);
    expect(all.length).toBeGreaterThan(0);
    // in backticks, as code: "as" is also a word of any sentence
    expect(wrong(all, d => (d.deprecated ?? '').includes(`\`${now}\``))).toEqual([]);
  });

  it.each(Object.entries(NEW_NAME))('%s has a new name, %s, that is described and not deprecated', (old, now) => {
    const taking = props.filter(d => d.prop === old).map(d => d.component);
    const all = props.filter(d => d.prop === now && taking.includes(d.component));
    expect(taking.filter(name => !all.some(d => d.component === name))).toEqual([]);
    expect(wrong(all, d => d.deprecated === undefined && d.text.length > 0)).toEqual([]);
  });

  it('no other prop is described with an old name', () => {
    const all = documentedProps();
    expect(all.length).toBeGreaterThan(5000);
    const named = new RegExp(`\\btag=|\`(${Object.keys(NEW_NAME).join('|')})\``);
    // a text may say which name is the old one
    const outdated = all.filter(d => d.deprecated === undefined && named.test(d.text) && !/\bold (name|spelling)\b/.test(d.text));
    expect(outdated.map(d => `${d.component} ${d.prop}: ${d.text}`)).toEqual([]);
  }, 60_000);

  it('href says that it makes a Card a link on its own', () => {
    const [href] = documentedProps(['href']).filter(d => d.component === 'Card');
    expect(href.text).toMatch(/anchor|link|<a>/);
    expect(href.text).not.toMatch(/\b(as|tag)="?a\b|\bwhen used with\b/);
  }, 60_000);
});

describe('what an editor says about a prop that does nothing where it is', () => {
  const DOES_NOTHING = /\b(does|do|has|have|changes?)\b[^.]*\b(nothing|no effect)\b/i;
  const read = (found: Documented | undefined) => {
    if (!found) return 'not in the type';
    if (found.deprecated === undefined) return 'not deprecated';
    if (found.deprecated.trim().includes('\n')) return `more than one line: ${found.deprecated}`;
    return DOES_NOTHING.test(found.deprecated) ? 'deprecated, does nothing' : `does not say so: "${found.deprecated}"`;
  };
  const reports = (component: string, names: readonly string[], within?: string) => {
    const all = documentedProps(names, within).filter(d => d.component === component);
    return Object.fromEntries(names.map(name => [name, read(all.find(d => d.prop === name))]));
  };
  const wanted = (names: readonly string[]) => Object.fromEntries(names.map(name => [name, 'deprecated, does nothing']));

  it.each([
    ['Field', NO_EFFECT_ON_FIELD],
    ['Input', NO_EFFECT_ON_TEXT_CONTROL],
    ['Textarea', NO_EFFECT_ON_TEXT_CONTROL],
    ['Select', NO_EFFECT_ON_TEXT_CONTROL],
  ])('%s says it on each', (component, names) => {
    expect(reports(component, names)).toEqual(wanted(names));
  }, 60_000);

  it('the overlayProps of a Modal say it on each', () => {
    expect(reports('Modal', NO_EFFECT_ON_SCRIM, 'overlayProps')).toEqual(wanted(NO_EFFECT_ON_SCRIM));
  }, 60_000);

  it('a component where the prop works does not', () => {
    const works = [
      ...documentedProps(NO_EFFECT_ON_FIELD).filter(d => ['Row', 'Col', 'Card', 'Stack'].includes(d.component)),
      ...documentedProps(NO_EFFECT_ON_TEXT_CONTROL).filter(d => ['Text', 'Code', 'Button'].includes(d.component)),
      ...documentedProps(NO_EFFECT_ON_SCRIM).filter(d => d.component === 'Overlay' || d.component === 'Modal'),
    ];
    expect(works.length).toBeGreaterThan(40);
    expect(works.filter(d => d.deprecated !== undefined).map(d => `${d.component} ${d.prop}`)).toEqual([]);
  }, 120_000);
});

describe('what the changelog says to an app whose types no longer compile', () => {
  // the section that names them, unreleased or not; its code is compiled in propAliasTypes.test.tsx
  const section = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf-8').split(/^## /m).find(s => s.includes('`DeprecatedKeys`'))!;
  const notes = section.split(/^(?:[-*] |### )/m).map(note => note.replace(/\s+/g, ' '));

  it.each([
    ['spreads HTML attributes, with their radioGroup, into a Field', [/\bField\b/, /HTMLAttributes/, /radioGroup/, /\bomit\b/i]],
    ['extends InputProps and the HTML attributes of an input, with their prefix', [/InputProps/, /InputHTMLAttributes/, /prefix/, /\bomit\b/i]],
  ])('names the app that %s, and what to write', (_, words) => {
    expect(notes.filter(note => words.every(word => word.test(note)))).not.toEqual([]);
  });
});
