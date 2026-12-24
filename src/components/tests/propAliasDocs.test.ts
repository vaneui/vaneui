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

type Documented = { component: string; prop: string; text: string; deprecated: string | undefined };

function documentedProps(names: readonly string[]): Documented[] {
  const root = path.resolve(__dirname, '../../..');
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
    return names.flatMap((prop) => {
      const found = type.getProperty(prop);
      if (!found) return [];
      const tag = found.getJsDocTags(checker).find(t => t.name === 'deprecated');
      return [{ component: symbol.name, prop, text: text(found.getDocumentationComment(checker)), deprecated: tag && text(tag.text) }];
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
});
