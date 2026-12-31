import '@testing-library/jest-dom';
import React, { StrictMode, memo, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  Badge, Card, Text, ThemeProvider, defaultTheme, useTheme,
  type ThemeDefaults, type ThemeExtraClasses, type ThemeProps, type ThemeProviderProps,
} from '../../index';
import { withBothNames } from '../ui/props';

// The same objects on each render are in themeProvider-stability.test.tsx; here they are new ones that hold the same.

type Options = Omit<ThemeProviderProps, 'children'>;
/** Options as an app without types may write them. */
const untyped = (options: { themeDefaults?: unknown; extraClasses?: unknown }): Options => options as Options;

let theme: ThemeProps | null = null;
let renders = 0;
beforeEach(() => { theme = null; renders = 0; });

const Consumer = memo(function Consumer() {
  theme = useTheme();
  renders++;
  return <Badge data-testid="badge">New</Badge>;
});
const badge = () => screen.getByTestId('badge');

const INLINE: Record<string, () => Options> = {
  'themeDefaults': () => ({ themeDefaults: { badge: { lg: true }, button: { main: { filled: true } } } }),
  'extraClasses': () => ({ extraClasses: { badge: { secondary: 'app-extra' }, card: { main: { md: 'app-card' } } } }),
  'both': () => ({ themeDefaults: { badge: { lg: true } }, extraClasses: { badge: { lg: 'app-extra' } } }),
  'empty ones': () => ({ themeDefaults: {}, extraClasses: { badge: {} } }),
  'both and mergeStrategy="replace"': () => ({ themeDefaults: { badge: { lg: true } }, extraClasses: { badge: { lg: 'app-extra' } }, mergeStrategy: 'replace' }),
};

describe.each(Object.entries(INLINE))('new objects of equal content: %s', (_name, options) => {
  const PAGES: Record<string, (step: number) => React.ReactElement> = {
    'a root provider': step => <ThemeProvider {...options()}><i>{step}</i><Consumer /></ThemeProvider>,
    'in StrictMode': step => <StrictMode><ThemeProvider {...options()}><i>{step}</i><Consumer /></ThemeProvider></StrictMode>,
    'a nested provider': step => (
      <ThemeProvider themeDefaults={{ text: { danger: true } }}>
        <ThemeProvider {...options()}><i>{step}</i><Consumer /></ThemeProvider>
      </ThemeProvider>
    ),
  };

  it.each(Object.entries(PAGES))('%s keeps its theme and draws nothing under it again', (_page, page) => {
    const { rerender } = render(page(0));
    const [first, before] = [theme, renders];
    for (const step of [1, 2, 3]) rerender(page(step));
    expect(theme === first).toBe(true);
    expect(renders).toBe(before);
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});

describe('what is compared by identity', () => {
  it('a themeOverride that stays the same runs once, however often equal objects come next to it', () => {
    const override = jest.fn((copy: ThemeProps) => { copy.badge.base += ' app-override'; return copy; });
    const page = () => <ThemeProvider themeOverride={override} themeDefaults={{ badge: { lg: true } }}><Consumer /></ThemeProvider>;
    const { rerender } = render(page());
    const first = theme;
    rerender(page());
    rerender(page());
    expect(override).toHaveBeenCalledTimes(1);
    expect(theme === first).toBe(true);
    expect(badge()).toHaveClass('app-override');
  });

  it('a new themeOverride runs again, next to equal objects too', () => {
    const page = (name: string) => (
      <ThemeProvider themeDefaults={{ badge: { lg: true } }} themeOverride={copy => { copy.badge.base += ` ${name}`; return copy; }}><Consumer /></ThemeProvider>
    );
    const { rerender } = render(page('app-first'));
    rerender(page('app-second'));
    expect(badge()).toHaveClass('app-second');
    expect(badge()).not.toHaveClass('app-first');
    expect(badge()).toHaveAttribute('data-size', 'lg');
  });

  it('a new theme comes through, next to equal objects too', () => {
    const page = (name: string) => <ThemeProvider theme={{ badge: { base: name } }} themeDefaults={{ badge: { lg: true } }}><Consumer /></ThemeProvider>;
    const { rerender } = render(page('app-first'));
    rerender(page('app-second'));
    expect(badge()).toHaveClass('app-second');
    expect(badge()).not.toHaveClass('app-first');
  });
});

describe('what changes comes through at once', () => {
  it('a new parent theme, under equal objects', () => {
    const page = (appearance: 'danger' | 'success') => (
      <ThemeProvider themeDefaults={{ badge: { [appearance]: true } }}>
        <ThemeProvider themeDefaults={{ badge: { lg: true } }} extraClasses={{ badge: { lg: 'app-extra' } }}><Consumer /></ThemeProvider>
      </ThemeProvider>
    );
    const { rerender } = render(page('danger'));
    rerender(page('success'));
    expect(badge()).toHaveAttribute('data-appearance', 'success');
    expect(badge()).toHaveAttribute('data-size', 'lg');
    expect(badge()).toHaveClass('app-extra');
    rerender(page('danger'));
    expect(badge()).toHaveAttribute('data-appearance', 'danger');
  });

  it('another mergeStrategy, with equal objects', () => {
    const page = (mergeStrategy: 'merge' | 'replace') => (
      <ThemeProvider themeDefaults={{ badge: { danger: true } }}>
        <ThemeProvider themeDefaults={{ badge: { lg: true } }} mergeStrategy={mergeStrategy}><Consumer /></ThemeProvider>
      </ThemeProvider>
    );
    const { rerender } = render(page('merge'));
    for (const [strategy, appearance] of [['replace', 'secondary'], ['merge', 'danger']] as const) {
      rerender(page(strategy));
      expect(badge()).toHaveAttribute('data-appearance', appearance);
    }
  });

  it('one of the two props, while the other stays equal', () => {
    const page = (size: 'lg' | 'xs', name: string) => (
      <ThemeProvider themeDefaults={{ badge: { [size]: true } }} extraClasses={{ badge: { pill: name } }}><Consumer /></ThemeProvider>
    );
    const { rerender } = render(page('lg', 'app-a'));
    for (const [size, name] of [['xs', 'app-a'], ['xs', 'app-b'], ['lg', 'app-b'], ['lg', 'app-a']] as const) {
      rerender(page(size, name));
      expect(badge()).toHaveAttribute('data-size', size);
      expect(badge()).toHaveClass(name);
      expect(badge()).not.toHaveClass(name === 'app-a' ? 'app-b' : 'app-a');
    }
  });

  it('a state of the app, on the render that changes it', () => {
    function App() {
      const [compact, setCompact] = useState(false);
      return (
        <ThemeProvider themeDefaults={{ badge: compact ? { xs: true } : undefined }}>
          <button onClick={() => setCompact(on => !on)}>compact</button><Consumer />
        </ThemeProvider>
      );
    }
    render(<App />);
    for (const size of ['xs', 'sm', 'xs']) {
      fireEvent.click(screen.getByText('compact'));
      expect(badge()).toHaveAttribute('data-size', size);
    }
  });
});

it('two objects of the same names and values differ when one records which name of a renamed key was edited', () => {
  const page = (row: object) => <ThemeProvider themeDefaults={{ row }}><Consumer /></ThemeProvider>;
  const edited = () => ({ ...withBothNames({ laptopHide: false }), desktopHide: true });
  // Object.entries leaves out the symbol key of the record
  const written = () => Object.fromEntries(Object.entries(edited()));
  expect(written()).toEqual({ laptopHide: false, desktopHide: true });
  const { rerender } = render(page(written()));
  for (const [row, hidden] of [[edited(), true], [written(), false], [edited(), true]] as const) {
    rerender(page(row));
    expect(theme!.row.defaults.laptopHide).toBe(hidden);
  }
});

describe('an object that the app edited in place', () => {
  it('and then an equal new one: the edited content is there', () => {
    const defaults: ThemeDefaults = { badge: { lg: true } };
    const classes: ThemeExtraClasses = { badge: { lg: 'app-first' } };
    const page = (options: Options) => <ThemeProvider {...options}><Consumer /></ThemeProvider>;
    const { rerender } = render(page({ themeDefaults: defaults, extraClasses: classes }));
    defaults.badge!.danger = true;
    classes.badge!.lg = 'app-second';
    rerender(page({ themeDefaults: { badge: { lg: true, danger: true } }, extraClasses: { badge: { lg: 'app-second' } } }));
    expect(badge()).toHaveAttribute('data-appearance', 'danger');
    expect(badge()).toHaveClass('app-second');
    expect(badge()).not.toHaveClass('app-first');
  });

  it('and then a new one with the content from before the edit', () => {
    const defaults: ThemeDefaults = { badge: { lg: true } };
    const page = (themeDefaults: ThemeDefaults) => <ThemeProvider themeDefaults={themeDefaults}><Consumer /></ThemeProvider>;
    const { rerender } = render(page(defaults));
    defaults.badge = { xs: true, danger: true };
    rerender(page({ badge: { lg: true } }));
    expect(badge()).toHaveAttribute('data-size', 'lg');
    expect(badge()).toHaveAttribute('data-appearance', 'secondary');
    rerender(page({ badge: { xs: true, danger: true } }));
    expect(badge()).toHaveAttribute('data-size', 'xs');
    expect(badge()).toHaveAttribute('data-appearance', 'danger');
  });

  it('again and again, with the edited object and copies of it by turns', () => {
    const defaults: { badge: Record<string, boolean> } = { badge: { lg: true } };
    const copy = () => ({ badge: { ...defaults.badge } }) as ThemeDefaults;
    const page = (themeDefaults: ThemeDefaults) => <ThemeProvider themeDefaults={themeDefaults}><Consumer /></ThemeProvider>;
    const { rerender } = render(page(defaults as ThemeDefaults));
    for (const appearance of ['danger', 'success', 'info', 'danger']) {
      defaults.badge = { lg: true };
      defaults.badge[appearance] = true;
      rerender(page(copy()));
      expect(badge()).toHaveAttribute('data-appearance', appearance);
      rerender(page(defaults as ThemeDefaults));
      expect(badge()).toHaveAttribute('data-appearance', appearance);
    }
  });
});

describe('from any content to any other, the theme is the one a new provider makes', () => {
  const values = defaultTheme.row.defaults as Record<string, boolean>;
  const CONTENTS: readonly { themeDefaults?: unknown; extraClasses?: unknown }[] = [
    {},
    { themeDefaults: {} },
    { themeDefaults: { badge: {} } },
    { themeDefaults: { badge: undefined } },
    { themeDefaults: { badge: null } },
    { themeDefaults: { badge: { sm: undefined } } },
    { themeDefaults: { badge: { sm: false } } },
    { themeDefaults: { badge: { sm: true } } },
    { themeDefaults: { badge: { sm: 1 } } },
    { themeDefaults: { badge: { sm: 'true' } } },
    // of two sizes the one written last wins
    { themeDefaults: { badge: { lg: true, xl: true } } },
    { themeDefaults: { badge: { xl: true, lg: true } } },
    { themeDefaults: { badge: { lg: true, danger: true } } },
    { themeDefaults: { badge: { danger: true, lg: true } } },
    { themeDefaults: { badge: { lg: true }, row: { danger: true } } },
    { themeDefaults: { row: { danger: true }, badge: { lg: true } } },
    { themeDefaults: { badge: { lg: true }, row: undefined } },
    { themeDefaults: { button: { main: { filled: true } } } },
    { themeDefaults: { button: { main: { filled: true }, spinner: { danger: true } } } },
    { themeDefaults: { button: { main: undefined } } },
    { themeDefaults: { row: { laptopHide: true } } },
    { themeDefaults: { row: { desktopHide: true } } },
    { themeDefaults: { row: { laptopHide: false, desktopHide: true } } },
    // the same names and values, as an app edits what it read, so the old name is the one that changed
    { themeDefaults: { row: { ...withBothNames({ laptopHide: false }), desktopHide: true } } },
    { themeDefaults: { row: { laptopHide: undefined, desktopHide: true } } },
    // what `useTheme()` gives an app, which remembers both names of a renamed key
    { themeDefaults: { row: { ...values, laptopHide: true } } },
    { themeDefaults: { row: { ...values, desktopHide: true } } },
    { themeDefaults: { row: values } },
    { themeDefaults: { badge: { as: 'b' } } },
    { extraClasses: { badge: { sm: 'app-a' } } },
    { extraClasses: { badge: { sm: 'app-a app-b' } } },
    { extraClasses: { badge: { sm: '' } } },
    { extraClasses: { badge: { sm: undefined } } },
    { extraClasses: { row: { laptopHide: 'app-a' } } },
    { extraClasses: { row: { desktopHide: 'app-a' } } },
    { themeDefaults: { badge: { sm: 'app-a' } } },
    { themeDefaults: { badge: { danger: true } }, extraClasses: { badge: { danger: 'app-a' } } },
    { themeDefaults: { badge: { danger: true } }, extraClasses: { badge: { sm: 'app-a' } } },
    { extraClasses: { badge: { defaults: { sm: 'app-a' } } } },
  ];

  /** New objects all the way down; a symbol key that a value carries stays. */
  const copyOf = <T,>(value: T): T => {
    if (typeof value !== 'object' || value === null) return value;
    const copy = Object.create(Object.getPrototypeOf(value) as object) as Record<PropertyKey, unknown>;
    for (const key of Reflect.ownKeys(value)) {
      const held = (value as Record<PropertyKey, unknown>)[key];
      Object.defineProperty(copy, key, { ...Object.getOwnPropertyDescriptor(value, key), value: typeof key === 'symbol' ? held : copyOf(held) });
    }
    return copy as T;
  };

  const sorted = (value: object) => Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, held]) => `${key}=${String(held)}`).join(' ');
  /** The nodes the contents reach, with what they are set to and what they give an element. */
  const settings = () => {
    const current = theme ?? defaultTheme;
    return [current.badge, current.row, current.button.main, current.button.spinner].map(node => {
      const { finalClasses, finalProps, Tag } = node.getComponentConfig({ laptopHide: undefined } as never);
      return [sorted(node.defaults), sorted(node.extraClasses), String(Tag), finalClasses, sorted(finalProps)].join('\n');
    }).join('\n\n');
  };

  it(`all ${CONTENTS.length * CONTENTS.length} pairs`, () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const Probe = memo(function Probe() { theme = useTheme(); return null; });
    const page = (at: number) => <ThemeProvider {...untyped(copyOf(CONTENTS[at]))}><Probe /></ThemeProvider>;
    const expected = CONTENTS.map((_, at) => {
      const { unmount } = render(page(at));
      const made = settings();
      unmount();
      return made;
    });
    expect(new Set(expected).size).toBeGreaterThan(CONTENTS.length / 2);

    const { rerender } = render(page(0));
    const stale: string[] = [];
    for (let from = 0; from < CONTENTS.length; from++) {
      for (let to = 0; to < CONTENTS.length; to++) {
        rerender(page(from));
        rerender(page(to));
        if (settings() !== expected[to]) stale.push(`${JSON.stringify(CONTENTS[from])} to ${JSON.stringify(CONTENTS[to])}`);
      }
    }
    warn.mockRestore();
    expect(stale.slice(0, 5)).toEqual([]);
  });
});

it('a page under inline customizations keeps every element as it was when its parent renders again', () => {
  const drawn: string[] = [];
  const Counted = memo(function Counted({ name }: { name: string }) {
    useTheme();
    drawn.push(name);
    return <Card><Text>{name}</Text></Card>;
  });
  const page = (count: number) => (
    <ThemeProvider themeDefaults={{ card: { main: { shadow: true } } }} extraClasses={{ card: { main: { shadow: 'app-shadow' } } }}>
      <Text>{count}</Text>
      {['one', 'two', 'three'].map(name => <Counted key={name} name={name} />)}
    </ThemeProvider>
  );
  const { container, rerender } = render(page(0));
  const html = container.innerHTML;
  rerender(page(1));
  expect(drawn).toEqual(['one', 'two', 'three']);
  expect(container.innerHTML).toBe(html.replace('>0<', '>1<'));
  expect(container.querySelectorAll('.app-shadow')).toHaveLength(3);
});
