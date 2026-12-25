import fs from 'fs';
import path from 'path';
import ts from 'typescript';

// An editor strikes a deprecated prop through and shows what to write instead, from the `@deprecated`
// tag on the prop's declaration. This reads the package's own types the way an editor does: every
// component, every prop with a new name.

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

/** The props with these names, or every prop the library declares itself (and React does not). */
function documentedProps(names?: readonly string[]): Documented[] {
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
    const type = checker.getTypeOfSymbolAtLocation(props, value.valueDeclaration);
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

describe('what the changelog says to an app whose types no longer compile', () => {
  // the section of the new names: `Unreleased`, or the version they were released in. The code it
  // has to give is compiled in propAliasTypes.test.tsx.
  const section = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf-8').split(/^## /m).find(s => s.includes('`DeprecatedKeys`'))!;
  const notes = section.split(/^(?:[-*] |### )/m).map(note => note.replace(/\s+/g, ' '));

  it.each([
    ['spreads HTML attributes, with their radioGroup, into a Field', [/\bField\b/, /HTMLAttributes/, /radioGroup/, /\bomit\b/i]],
    ['extends InputProps and the HTML attributes of an input, with their prefix', [/InputProps/, /InputHTMLAttributes/, /prefix/, /\bomit\b/i]],
  ])('names the app that %s, and what to write', (_, words) => {
    expect(notes.filter(note => words.every(word => word.test(note)))).not.toEqual([]);
  });
});
