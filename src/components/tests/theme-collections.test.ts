import { COMPONENT, ComponentKeys, DeprecatedKeys, defaultTheme, themeDefaults, type ThemeExtraClasses } from '../../';

// Utility to compare sets irrespective of order
const toSorted = (arr: string[]) => [...arr].sort();

type Mapper = { getClasses: (keys: Record<string, string>) => string[] };
type Node = { path: string; base: string; themes: unknown };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Every theme node in `defaultTheme`, at any depth. */
function themeNodes(tree: object = defaultTheme, path = ''): Node[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    if (!isObject(value)) return [];
    const at = path ? `${path}.${key}` : key;
    return 'base' in value && 'themes' in value
      ? [{ path: at, base: value.base as string, themes: value.themes }]
      : themeNodes(value, at);
  });
}

const mappersIn = (tree: unknown): Mapper[] => {
  if (!isObject(tree)) return [];
  return 'getClasses' in tree ? [tree as unknown as Mapper] : Object.values(tree).flatMap(mappersIn);
};

const tokensOf = (classes: string[]): string[] => classes.flatMap(name => name.split(/\s+/)).filter(Boolean);
/** A class that always applies: no variant, child selector or value in brackets. */
const isPlain = (token: string): boolean => !/[:[(]/.test(token);
const camelCase = (token: string): string => token.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

/** A state, a size or the place in a table cell (`verticalAlign` sets a variable): no utility class of their name. */
const NOT_ONE_UTILITY = ['size', 'skeleton', 'disabled', 'readOnly', 'autosize', 'verticalAlign'];

const propGroups = Object.entries(ComponentKeys).filter(([category]) => !NOT_ONE_UTILITY.includes(category));
const isOldName = (prop: string): boolean => prop in DeprecatedKeys;

/** The prop for every class that has one: read from the class mappers, so a new prop is in it by itself. */
function propsByClass(): Map<string, string> {
  const found = new Map<string, string>();
  const mappers = new Set(themeNodes().flatMap(node => mappersIn(node.themes)));
  for (const mapper of mappers) {
    const always = new Set(tokensOf(mapper.getClasses({})));
    for (const [category, props] of propGroups) {
      for (const prop of props.filter(name => !isOldName(name))) {
        const tokens = tokensOf(mapper.getClasses({ [category]: prop })).filter(token => !always.has(token));
        if (tokens.length === 1 && isPlain(tokens[0]) && !found.has(tokens[0])) found.set(tokens[0], prop);
      }
    }
  }
  return found;
}

/** A prop is named after its class, also when it emits more than that class (`truncate`, `h-screen`). */
const propNames = new Set<string>(propGroups.flatMap(([, props]) => [...props]));

describe('Theme structure consistency', () => {
  test('COMPONENT contains the same items as ThemeProps (defaultTheme keys)', () => {
    const componentList = Array.from(COMPONENT);
    const themeKeys = Object.keys(defaultTheme);

    expect(toSorted(themeKeys)).toEqual(toSorted(componentList));
  });

  test('ThemeExtraClasses contains all items from COMPONENT (including checkbox nested structure)', () => {
    // Complete on purpose: TypeScript reports a component that ThemeExtraClasses lacks.
    const allExtraClasses: ThemeExtraClasses = {
      button: {},
      iconButton: {},
      badge: {},
      chip: {},
      code: {},
      kbd: {},
      mark: {},
      icon: {},
      card: {},
      field: { main: {}, label: {}, description: {}, error: {} },
      alert: {},
      spinner: {},
      progress: { main: {}, fill: {} },
      divider: {},
      container: {},
      row: {},
      col: {},
      stack: {},
      section: {},
      grid2: {},
      grid3: {},
      grid4: {},
      grid5: {},
      grid6: {},
      pageTitle: {},
      sectionTitle: {},
      title: {},
      text: {},
      blockquote: {},
      blockquoteCite: {},
      link: {},
      list: {},
      listItem: {},
      checkbox: { input: {}, check: {}, wrapper: {} },
      label: {},
      img: {},
      input: {},
      inputErrorIcon: {},
      inputWrapper: {},
      textarea: {},
      select: {},
      selectChevron: {},
      selectWrapper: {},
      switch: { input: {}, thumb: {}, wrapper: {} },
      radio: { input: {}, dot: {}, wrapper: {} },
      radioGroup: {},
      overlay: {},
      modal: {},
      popup: {},
      tooltip: {},
      menu: {},
      navLink: {},
      table: {},
      inputSection: {},
      avatar: {},
      avatarGroup: {},
      skeleton: {},
      breadcrumb: { main: {}, list: {}, item: {}, separator: {} },
      segmentedControl: { main: {}, item: {} },
      accordion: { main: {}, item: {}, summary: {}, content: {}, chevron: {} },
    };

    // At runtime, also ensure the keys align with COMPONENT
    const extraKeys = Object.keys(allExtraClasses);
    const componentList = Array.from(COMPONENT);

    expect(toSorted(extraKeys)).toEqual(toSorted(componentList));
  });

  describe('Classes that have a boolean prop', () => {
    const byClass = propsByClass();
    const propFor = (token: string): string | undefined =>
      byClass.get(token) ?? (propNames.has(camelCase(token)) ? camelCase(token) : undefined);

    test('are read from the class mappers', () => {
      const samples = {
        'items-center': 'itemsCenter', 'flex-col': 'column', 'flex-nowrap': 'flexNowrap', 'rounded-full': 'pill',
        'font-medium': 'fontMedium', 'font-sans': 'fontSans', 'list-disc': 'listDisc', 'truncate': 'truncate',
        'h-screen': 'hScreen', 'transition': 'transition', 'shrink-0': 'noShrink', 'flex-1': 'flex1',
        'self-center': 'alignSelfCenter', 'justify-self-end': 'justifySelfEnd', 'aspect-square': 'aspectSquare',
        'min-w-0': 'minW0', 'max-w-md': 'maxWMd', 'max-w-prose': 'maxWProse', 'min-h-dvh': 'minHDvh', 'text-balance': 'textBalance', 'tabular-nums': 'tabularNums',
      };
      expect(Object.fromEntries(Object.keys(samples).map(token => [token, propFor(token)]))).toEqual(samples);
      for (const token of ['appearance-none', 'align-middle', 'mx-auto', 'inset-0', 'select-none', 'vane-button']) {
        expect(propFor(token)).toBeUndefined();
      }
    });

    test('are in no base class string', () => {
      const nodes = themeNodes();
      expect(nodes.map(node => node.path)).toEqual(expect.arrayContaining(['badge', 'button.main', 'navLink.label']));
      // the class of a base string always wins, so no prop and no provider could take it off
      const violations = nodes.flatMap(({ path, base }) =>
        tokensOf([base])
          .filter(token => isPlain(token) && propFor(token) !== undefined)
          .map(token => `${path}: base class "${token}" should use "${propFor(token)}" in defaults instead`)
      );
      expect(violations).toEqual([]);
    });
  });

  test('themeDefaults aggregator covers every component in defaultTheme', () => {
    // A component missing from theme/defaults.ts cannot be changed through themeDefaults.
    const missing: string[] = [];

    for (const key of Object.keys(defaultTheme)) {
      const themeValue = (defaultTheme as unknown as Record<string, unknown>)[key];
      const defaultsValue = (themeDefaults as unknown as Record<string, unknown>)[key];

      if (themeValue && typeof themeValue === 'object' && 'defaults' in themeValue) {
        // Flat component (e.g., badge, divider, iconButton)
        if (defaultsValue === undefined) {
          missing.push(key);
        }
      } else if (themeValue && typeof themeValue === 'object') {
        // Nested component group (e.g., button.main, modal.content, menu.item)
        if (defaultsValue === undefined) {
          // Entire group missing
          for (const subKey of Object.keys(themeValue)) {
            missing.push(`${key}.${subKey}`);
          }
        } else if (typeof defaultsValue === 'object') {
          for (const subKey of Object.keys(themeValue)) {
            if ((defaultsValue as Record<string, unknown>)[subKey] === undefined) {
              missing.push(`${key}.${subKey}`);
            }
          }
        }
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `The following components are in defaultTheme but missing from themeDefaults aggregator ` +
        `(src/components/ui/theme/defaults.ts):\n` +
        missing.map(k => `  - ${k}`).join('\n') +
        `\n\nEvery component must have its defaults in the aggregator ` +
        `so they are customizable via ThemeProvider.`
      );
    }

    expect(missing).toEqual([]);
  });
});
