import '@testing-library/jest-dom';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import {
  Accordion, AccordionItem, Alert, Blockquote, Button, Card, Checkbox, Col, ComponentCategories, ComponentKeys, Field, Grid2,
  Grid3, Grid4, Grid5, Grid6, Img, Input, List, ListItem, PageTitle, Progress, Radio, Row, Section, SectionTitle, Select,
  Skeleton, Stack, Switch, Text, Textarea, ThemeProvider, Title, defaultTheme,
} from '../../index';
import type { ComponentKey } from '../../index';
import { ComponentTheme } from '../ui/theme/common/ComponentTheme';

// Drawn widths and column counts are measured in e2e/width-columns.spec.ts; here is what each prop writes, and where.

/** Props by name, so that a list drives the tests. The types are checked in propsCategoriesAlignment.test.ts. */
type Flags = Record<string, unknown>;
type Draw = (props?: Flags) => ReactElement;
type ProviderProps = Partial<Parameters<typeof ThemeProvider>[0]>;

const MAX_WIDTHS = {
  maxWXs: 'max-w-xs', maxWSm: 'max-w-sm', maxWMd: 'max-w-md', maxWLg: 'max-w-lg', maxWXl: 'max-w-xl', maxWProse: 'max-w-prose',
};
/** A picture has no width of its own to stop at, so its maximum is never wider than its parent. */
const PICTURE_WIDTHS: typeof MAX_WIDTHS = {
  maxWXs: 'max-w-[min(100%,var(--container-xs))]', maxWSm: 'max-w-[min(100%,var(--container-sm))]',
  maxWMd: 'max-w-[min(100%,var(--container-md))]', maxWLg: 'max-w-[min(100%,var(--container-lg))]',
  maxWXl: 'max-w-[min(100%,var(--container-xl))]', maxWProse: 'max-w-[min(100%,65ch)]',
};
const MAX_WIDTH_KEYS = Object.keys(MAX_WIDTHS) as Array<keyof typeof MAX_WIDTHS>;

/** Every component that takes a maximum width, by the path of its theme. */
const CAPPED: Record<string, Draw> = {
  'card.main': props => <Card {...props}>Sign in</Card>,
  row: props => <Row {...props}>Sign in</Row>,
  col: props => <Col {...props}>Sign in</Col>,
  stack: props => <Stack {...props}>Sign in</Stack>,
  section: props => <Section {...props}>Sign in</Section>,
  grid2: props => <Grid2 {...props}>Cell</Grid2>,
  grid3: props => <Grid3 {...props}>Cell</Grid3>,
  grid4: props => <Grid4 {...props}>Cell</Grid4>,
  grid5: props => <Grid5 {...props}>Cell</Grid5>,
  grid6: props => <Grid6 {...props}>Cell</Grid6>,
  text: props => <Text {...props}>Copy</Text>,
  title: props => <Title {...props}>Copy</Title>,
  sectionTitle: props => <SectionTitle {...props}>Copy</SectionTitle>,
  pageTitle: props => <PageTitle {...props}>Copy</PageTitle>,
  blockquote: props => <Blockquote {...props}>Copy</Blockquote>,
  list: props => <List {...props}><ListItem>One</ListItem></List>,
  input: props => <Input aria-label="Name" {...props} />,
  textarea: props => <Textarea aria-label="Notes" {...props} />,
  select: props => <Select aria-label="Plan" {...props}><option>Pro</option></Select>,
  'field.main': props => <Field label="Email" {...props}><Input /></Field>,
  alert: props => <Alert {...props}>Saved</Alert>,
  'accordion.main': props => <Accordion {...props}><AccordionItem title="Cost">Nothing</AccordionItem></Accordion>,
  img: props => <Img src="/a.png" alt="" {...props} />,
  skeleton: props => <Skeleton {...props} />,
  'progress.main': props => <Progress aria-label="Upload" value={40} {...props} />,
  'button.main': props => <Button {...props}>Save</Button>,
};

/** Controls drawn in a box around the field: the box is what a reader sees as the control. */
const BOXED: Record<string, [node: string, draw: Draw]> = {
  'an Input with a prefix': ['input', props => <Input aria-label="Site" prefix="https://" {...props} />],
  'an Input with a suffix': ['input', props => <Input aria-label="Weight" suffix="kg" {...props} />],
  'an invalid Input': ['input', props => <Input aria-label="Email" invalid {...props} />],
  'a Select': ['select', props => <Select aria-label="Plan" {...props}><option>Pro</option></Select>],
  'a Select with a prefix': ['select', props => <Select aria-label="Plan" prefix="$" {...props}><option>Pro</option></Select>],
};

const TOGGLES: Record<string, Draw> = {
  checkbox: props => <Checkbox aria-label="Agree" {...props} />,
  radio: props => <Radio aria-label="Monthly" {...props} />,
  switch: props => <Switch aria-label="Wi-Fi" {...props} />,
};

/** The theme nodes that keep out of it: a size of their own, an overlay, a part, a toggle. */
const UNCAPPED = [
  'container', 'overlay', 'popup', 'tooltip', 'modal', 'menu', 'card.header', 'card.body', 'card.footer', 'table',
  'checkbox', 'radio', 'switch',
];

/** The value at the end of a path (`card.main`) as a provider takes it. */
const atPath = (path: string, value: unknown): Flags =>
  path.split('.').reduceRight<unknown>((inner, key) => ({ [key]: inner }), value) as Flags;

const draw = (ui: ReactElement, provider: ProviderProps = {}) =>
  render(<ThemeProvider theme={defaultTheme}><ThemeProvider {...provider}>{ui}</ThemeProvider></ThemeProvider>)
    .container.firstElementChild as HTMLElement;

/** The element a reader sees as the component: the wrapper of a plain Input has no box. */
const shown = (outer: HTMLElement) => (outer.classList.contains('contents') ? outer.querySelector('input')! : outer) as HTMLElement;

const maxWidthsOf = (element: Element) => [...element.classList].filter(name => name.startsWith('max-w-'));
const maxWidthsIn = (outer: HTMLElement) => [outer, ...outer.querySelectorAll('*')].flatMap(maxWidthsOf);

/** The categories of every node of the default theme, by its path. */
function categoriesByNode(): Map<string, readonly string[]> {
  const nodes = new Map<string, readonly string[]>();
  const walk = (node: unknown, path: string[]) => {
    if (node instanceof ComponentTheme) {
      nodes.set(path.join('.'), (node as unknown as { categories: readonly string[] }).categories);
    } else if (node && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) walk(child, [...path, key]);
    }
  };
  walk(defaultTheme, []);
  return nodes;
}
const nodesWith = (category: string) => [...categoriesByNode()].filter(([, categories]) => categories.includes(category)).map(([path]) => path);

const NEW_KEY = /^(maxW|mobileCols|tabletCols)/;
/** The new props React handed to an element: it drops an unknown `true` and reports each name only once. */
const leaked = (outer: HTMLElement) => [outer, ...outer.querySelectorAll('*')].flatMap(element => {
  const handle = Object.keys(element).find(key => key.startsWith('__reactProps$'));
  if (!handle) throw new Error(`no React props on <${element.tagName.toLowerCase()}>`);
  return Object.keys((element as unknown as Record<string, Flags>)[handle]).filter(key => NEW_KEY.test(key));
});

let errors: jest.SpyInstance;
let warnings: jest.SpyInstance;
beforeEach(() => {
  errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  warnings = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  errors.mockRestore();
  warnings.mockRestore();
});

describe('maximum width', () => {
  it('is a category of its own', () => {
    expect((ComponentKeys as Flags).maxW).toEqual(MAX_WIDTH_KEYS);
  });

  describe.each(Object.entries(CAPPED))('%s', (path, component) => {
    const written = path === 'img' ? PICTURE_WIDTHS : MAX_WIDTHS;
    const fromProvider = (key: string) => ({ themeDefaults: atPath(path, { [key]: true }) }) as ProviderProps;

    it.each(MAX_WIDTH_KEYS)('writes %s once and hands nothing to the DOM', key => {
      const outer = draw(component({ [key]: true }));
      expect(maxWidthsOf(shown(outer))).toEqual([written[key]]);
      expect(maxWidthsIn(outer)).toEqual([written[key]]);
      expect(leaked(outer)).toEqual([]);
      expect(errors).not.toHaveBeenCalled();
      expect(warnings).not.toHaveBeenCalled();
    });

    it('has none without the prop', () => {
      expect(maxWidthsOf(shown(draw(component())))).toEqual([]);
    });

    it('takes one from a provider, which a prop on the element replaces and false turns off', () => {
      expect(maxWidthsOf(shown(draw(component(), fromProvider('maxWMd'))))).toEqual([written.maxWMd]);
      expect(maxWidthsOf(shown(draw(component({ maxWXl: true }), fromProvider('maxWMd'))))).toEqual([written.maxWXl]);
      const off = draw(component({ maxWMd: false }), fromProvider('maxWMd'));
      expect({ classes: maxWidthsIn(off), leaked: leaked(off) }).toEqual({ classes: [], leaked: [] });
    });

    it('takes the extra classes a provider names by the key, with that key alone', () => {
      const extra = { extraClasses: atPath(path, { maxWMd: 'app-narrow' }) } as ProviderProps;
      expect(shown(draw(component({ maxWMd: true }), extra))).toHaveClass(written.maxWMd, 'app-narrow');
      expect(shown(draw(component({ maxWLg: true }), extra))).not.toHaveClass('app-narrow');
    });

    it("gives way to an app's own class", () => {
      const outer = draw(component({ maxWMd: true, className: 'max-w-40' }));
      expect({ classes: maxWidthsIn(outer), leaked: leaked(outer) }).toEqual({ classes: ['max-w-40'], leaked: [] });
    });

    it('is listed for the component in ComponentCategories', () => {
      expect(ComponentCategories[path.split('.')[0] as ComponentKey]).toContain('maxW');
    });

    it('warns about two at once', () => {
      draw(component({ maxWLg: true, maxWXs: true }));
      expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/conflicting maxW props .*: maxWXs, maxWLg — "maxWXs" wins/));
    });
  });

  it('takes a class of the app from a themeOverride, also where the text or picture sets the width', () => {
    const themeOverride: ProviderProps['themeOverride'] = theme => {
      for (const node of [theme.text, theme.img]) node.themes.layout.maxW.maxWMd = 'app-narrow';
      return theme;
    };
    for (const component of [<Text key="text" truncate maxWMd>Sign in</Text>, <Img key="img" src="/a.png" alt="" maxWMd />]) {
      const outer = draw(component, { themeOverride });
      expect(outer).toHaveClass('app-narrow');
      expect(maxWidthsOf(outer)).toEqual([]);
    }
  });

  it('wins over the "no maximum" of wScreen', () => {
    for (const component of [CAPPED['card.main'], CAPPED.section, CAPPED.input, CAPPED.select]) {
      const outer = draw(component({ wScreen: true, maxWMd: true }));
      expect(shown(outer)).toHaveClass('w-screen', 'max-w-md');
      expect(maxWidthsIn(outer)).toEqual(['max-w-md']);
    }
  });

  describe.each(Object.entries(BOXED))('%s', (_name, [node, component]) => {
    const field = (outer: HTMLElement) => outer.querySelector('input, select')!;

    it('holds the whole control to the maximum, not the field inside it', () => {
      const plain = draw(component());
      const outer = draw(component({ maxWMd: true }));
      expect(maxWidthsOf(outer)).toEqual(['max-w-md']);
      expect(field(outer).className).toBe(field(plain).className);
      expect(leaked(outer)).toEqual([]);
    });

    it('does so for a maximum from a provider too', () => {
      const outer = draw(component(), { themeDefaults: { [node]: { maxWMd: true } } } as ProviderProps);
      expect(maxWidthsOf(outer)).toEqual(['max-w-md']);
    });

    it('lets a prop replace the maximum of a provider, and false turn it off', () => {
      const provider = { themeDefaults: { [node]: { maxWMd: true } } } as ProviderProps;
      expect(maxWidthsIn(draw(component({ maxWXl: true }), provider))).toEqual(['max-w-xl']);
      expect(maxWidthsIn(draw(component({ maxWMd: false }), provider))).toEqual([]);
    });
  });

  it('reaches the Field that draws its own control, not the control', () => {
    for (const type of ['email', 'textarea', 'select'] as const) {
      const outer = draw(<Field type={type} label="Contact" {...({ maxWMd: true } as Flags)} />);
      expect(maxWidthsOf(outer)).toEqual(['max-w-md']);
      expect(maxWidthsIn(outer)).toEqual(['max-w-md']);
      expect(leaked(outer)).toEqual([]);
    }
  });

  it('is on each of these components', () => {
    expect(nodesWith('maxW')).toEqual(expect.arrayContaining(Object.keys(CAPPED)));
  });

  // passes before the props exist: it holds the shared category lists to the components that ask for the prop
  it('is on no Container, overlay, Card or table part, nor on a toggle', () => {
    const nodes = [...categoriesByNode().keys()];
    const isUncapped = (path: string) => UNCAPPED.some(start => path === start || path.startsWith(`${start}.`));
    expect(UNCAPPED.filter(start => !nodes.some(path => path === start || path.startsWith(`${start}.`)))).toEqual([]);
    expect(nodesWith('maxW').filter(isUncapped)).toEqual([]);
  });

  // passes before the props exist: PLACING_CATEGORIES of utils/placing.ts serves the toggles too
  it.each(Object.entries(TOGGLES))('does nothing on a %s, by a prop or a provider', (node, toggle) => {
    const provider = { themeDefaults: { [node]: { input: { maxWMd: true }, wrapper: { maxWMd: true } } } } as ProviderProps;
    expect(maxWidthsIn(draw(toggle({ maxWMd: true })))).toEqual([]);
    expect(maxWidthsIn(draw(toggle(), provider))).toEqual([]);
  });
});

const GRIDS = { grid2: Grid2, grid3: Grid3, grid4: Grid4, grid5: Grid5, grid6: Grid6 };
type GridName = keyof typeof GRIDS;
const GRID_NAMES = Object.keys(GRIDS) as GridName[];

/** The columns each Grid shows by itself. */
const OWN: Record<GridName, { desktop: number; tablet: number; phone: number }> = {
  grid2: { desktop: 2, tablet: 2, phone: 1 },
  grid3: { desktop: 3, tablet: 2, phone: 1 },
  grid4: { desktop: 4, tablet: 2, phone: 2 },
  grid5: { desktop: 5, tablet: 3, phone: 2 },
  grid6: { desktop: 6, tablet: 4, phone: 2 },
};
const WIDTHS = { desktop: 1280, tablet: 900, phone: 375 };
/** The widest px each `max-*` variant of a column class reaches. */
const REACH: Record<string, number> = { 'max-tablet': 1023, 'max-mobile': 767 };

/** The columns the classes of a grid give at each width: the class of the narrowest reach wins there. */
function columnsOf(grid: HTMLElement, own: number) {
  const classes = [...grid.classList].flatMap(name => {
    const [, variant, value] = /^(?:(max-\w+):)?grid-cols-(.+)$/.exec(name) ?? [];
    return value ? [{ reach: variant ? REACH[variant] : Infinity, value }] : [];
  }).sort((a, b) => a.reach - b.reach);
  const at = (width: number) => {
    const { value } = classes.find(({ reach }) => width <= reach)!;
    if (value === '(--vane-grid-all)') return own;
    return value === '(--vane-grid-fit)' ? 'fit' : Number(value);
  };
  return { desktop: at(WIDTHS.desktop), tablet: at(WIDTHS.tablet), phone: at(WIDTHS.phone) };
}

const TABLET_KEYS = ['tabletCols1', 'tabletCols2', 'tabletCols3', 'tabletCols4'];
const MOBILE_KEYS = ['mobileCols1', 'mobileCols2', 'mobileCols3'];
const countOf = (key: string) => Number(key.slice(-1));

describe('columns on a phone and a tablet', () => {
  const drawGrid = (name: GridName, props: Flags = {}, provider?: ProviderProps) => {
    const Grid = GRIDS[name];
    return draw(<Grid {...props}>Cell</Grid>, provider);
  };
  const columns = (name: GridName, props?: Flags, provider?: ProviderProps) => {
    const grid = drawGrid(name, props, provider);
    expect(leaked(grid)).toEqual([]);
    return columnsOf(grid, OWN[name].desktop);
  };

  it('are two categories, on the Grids alone', () => {
    expect((ComponentKeys as Flags).tabletCols).toEqual(TABLET_KEYS);
    expect((ComponentKeys as Flags).mobileCols).toEqual(MOBILE_KEYS);
    expect(nodesWith('tabletCols')).toEqual(GRID_NAMES);
    expect(nodesWith('mobileCols')).toEqual(GRID_NAMES);
  });

  describe.each(GRID_NAMES)('%s', name => {
    const own = OWN[name];

    // passes before the props exist: it checks the reader of the classes
    it('shows its own columns without them', () => {
      expect(columns(name)).toEqual(own);
    });

    it.each(TABLET_KEYS)('%s sets the tablet, and a phone never shows more', key => {
      expect(columns(name, { [key]: true })).toEqual({
        desktop: own.desktop, tablet: countOf(key), phone: Math.min(own.phone, countOf(key)),
      });
    });

    it.each(MOBILE_KEYS)('%s sets the phone alone', key => {
      expect(columns(name, { [key]: true })).toEqual({ ...own, phone: countOf(key) });
    });

    it('takes both, each at its own width', () => {
      for (const tablet of TABLET_KEYS) {
        for (const phone of MOBILE_KEYS) {
          expect({ tablet, phone, columns: columns(name, { [tablet]: true, [phone]: true }) })
            .toEqual({ tablet, phone, columns: { desktop: own.desktop, tablet: countOf(tablet), phone: countOf(phone) } });
        }
      }
    });

    it('takes them next to noCollapse, which keeps the other widths', () => {
      const n = own.desktop;
      expect(columns(name, { noCollapse: true, mobileCols1: true })).toEqual({ desktop: n, tablet: n, phone: 1 });
      expect(columns(name, { noCollapse: true, mobileCols2: true })).toEqual({ desktop: n, tablet: n, phone: 2 });
      expect(columns(name, { noCollapse: true, tabletCols2: true })).toEqual({ desktop: n, tablet: 2, phone: 2 });
      expect(columns(name, { noCollapse: true, tabletCols2: true, mobileCols1: true })).toEqual({ desktop: n, tablet: 2, phone: 1 });
    });

    it('takes them next to autoFit, which keeps the other widths', () => {
      expect(columns(name, { autoFit: true, mobileCols2: true })).toEqual({ desktop: 'fit', tablet: 'fit', phone: 2 });
      expect(columns(name, { autoFit: true, tabletCols3: true, mobileCols1: true })).toEqual({ desktop: 'fit', tablet: 3, phone: 1 });
      expect(columns(name, { autoFit: true, tabletCols1: true })).toMatchObject({ desktop: 'fit', tablet: 1 });
    });

    it('takes them from a provider, which a prop on the element replaces and false turns off', () => {
      const provider = { themeDefaults: { [name]: { tabletCols3: true, mobileCols3: true } } } as ProviderProps;
      expect(columns(name, {}, provider)).toEqual({ desktop: own.desktop, tablet: 3, phone: 3 });
      expect(columns(name, { tabletCols1: true, mobileCols2: true }, provider)).toEqual({ desktop: own.desktop, tablet: 1, phone: 2 });
      expect(columns(name, { tabletCols3: false, mobileCols3: false }, provider)).toEqual(own);
    });

    it('takes the extra classes a provider names by the key, with that key alone', () => {
      const extra = { extraClasses: { [name]: { mobileCols1: 'app-phone', tabletCols3: 'app-tablet' } } } as ProviderProps;
      expect(drawGrid(name, { mobileCols1: true, tabletCols3: true }, extra)).toHaveClass('app-phone', 'app-tablet');
      const other = drawGrid(name, { mobileCols2: true, tabletCols2: true }, extra);
      expect(other).not.toHaveClass('app-phone');
      expect(other).not.toHaveClass('app-tablet');
    });

    it("give way to an app's own class at its width", () => {
      const props = { mobileCols1: true, tabletCols3: true };
      expect(columns(name, { ...props, className: 'max-mobile:grid-cols-4' })).toEqual({ desktop: own.desktop, tablet: 3, phone: 4 });
      expect(columns(name, { ...props, className: 'max-tablet:grid-cols-4' })).toEqual({ desktop: own.desktop, tablet: 4, phone: 1 });
    });
  });

  it('warn about two of a kind at once', () => {
    drawGrid('grid4', { mobileCols2: true, mobileCols1: true });
    expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/conflicting mobileCols props .*: mobileCols1, mobileCols2/));
    drawGrid('grid4', { tabletCols3: true, tabletCols1: true });
    expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/conflicting tabletCols props .*: tabletCols1, tabletCols3/));
  });

  it('do not warn next to each other', () => {
    expect(leaked(drawGrid('grid4', { mobileCols1: true, tabletCols3: true, noCollapse: true }))).toEqual([]);
    expect(warnings).not.toHaveBeenCalled();
  });
});
